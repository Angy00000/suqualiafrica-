import { useState } from 'react';
import { api, date, label, opts } from '../../lib/client';
import { lireFichierLocal } from '../../lib/photo';
import { useData, Loading, PageHead, Badge, Modal, Field, Select, run, toast, EmptyArt } from '../ui';

const taille = (o) => (!o ? '' : o > 1048576 ? (o / 1048576).toFixed(1) + ' Mo' : Math.max(1, Math.round(o / 1024)) + ' Ko');
const ouvrir = (d) => (d.fichier_nom ? `/api/documents/${d.id}/fichier` : d.lien);

export function AjoutDocument({ ctx, initial, onClose, onSaved }) {
  const [f, setF] = useState({ titre: '', categorie: 'autre', lien: '', fichier: null, confidentiel: false, ...initial });
  const [busy, setBusy] = useState(false);
  async function choisir(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { const r = await lireFichierLocal(file); setF((x) => ({ ...x, fichier: r, titre: x.titre || file.name.replace(/\.[^.]+$/, '') })); } catch (er) { toast(er.message, 'error'); }
  }
  async function save() {
    setBusy(true);
    try { await run(() => api('documents', { method: 'POST', body: f }), 'Document ajouté'); onSaved(); } catch { setBusy(false); }
  }
  return (
    <Modal title="Ajouter un document" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" disabled={busy || !f.titre.trim() || (!f.fichier && !f.lien)} onClick={save}>{busy ? 'Envoi…' : 'Ajouter'}</button></>}>
      <div className="form-grid">
        <Field label="Fichier (PDF, image, Word, Excel, PowerPoint ; 3 Mo au plus)" full>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <label className="btn small">📎 {f.fichier ? 'Changer' : 'Choisir un fichier'}<input type="file" accept=".pdf,image/*,.doc,.docx,.xls,.xlsx,.ppt,.pptx" onChange={choisir} style={{ display: 'none' }} /></label>
            {f.fichier && <span className="small">{f.fichier.nom}</span>}
          </div>
        </Field>
        {!f.fichier && <Field label="… ou un lien (Google Drive, Dropbox…)" full><input value={f.lien} onChange={(e) => setF({ ...f, lien: e.target.value })} placeholder="https://…" /></Field>}
        <Field label="Titre *" full><input value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} /></Field>
        <Field label="Catégorie"><Select value={f.categorie} onChange={(v) => setF({ ...f, categorie: v })} options={opts('cat_document')} /></Field>
        {ctx.canWrite('confidentiel') && <Field label="Accès"><Select value={f.confidentiel ? '1' : ''} onChange={(v) => setF({ ...f, confidentiel: v === '1' })} options={[['', "Toute l'équipe"], ['1', 'Confidentiel (direction et finances)']]} /></Field>}
      </div>
    </Modal>
  );
}

// Bloc de documents sur une fiche partenaire ou projet
export function ListeDocuments({ ctx, docs, partenaire_id, projet_id, onChange }) {
  const [ajout, setAjout] = useState(false);
  return (
    <div className="card">
      <div className="card-head"><h3>Documents</h3>{ctx.canWrite('documents') && <button className="btn small" onClick={() => setAjout(true)}>+ Ajouter</button>}</div>
      {!docs?.length ? <div className="empty">Aucun document.</div> : (
        <div className="table-wrap"><table className="t"><tbody>
          {docs.map((d) => <tr key={d.id}><td><a href={ouvrir(d)} target="_blank" rel="noreferrer"><b>{d.titre}</b></a><div className="small muted">{label('cat_document', d.categorie)} · {date(d.created_at)}{d.taille ? ' · ' + taille(d.taille) : ''}</div></td></tr>)}
        </tbody></table></div>
      )}
      {ajout && <AjoutDocument ctx={ctx} initial={{ partenaire_id, projet_id, categorie: projet_id ? 'projet' : 'convention' }} onClose={() => setAjout(false)} onSaved={() => { setAjout(false); onChange(); }} />}
    </div>
  );
}

export default function Documents({ ctx }) {
  const { data, error, reload } = useData(() => api('documents'));
  const [ajout, setAjout] = useState(false);
  const [cat, setCat] = useState('');
  const [rech, setRech] = useState('');
  const w = ctx.canWrite('documents');
  const liste = (data || []).filter((d) => (!cat || d.categorie === cat) && (!rech || `${d.titre} ${d.partenaire || ''} ${d.projet || ''}`.toLowerCase().includes(rech.toLowerCase())));
  return (
    <>
      <PageHead title="Documents" sub="Statuts, politiques, conventions, rapports, PV et pièces de Suquali Africa">
        {w && <button className="btn primary" onClick={() => setAjout(true)}>+ Document</button>}
      </PageHead>
      <div className="toolbar" style={{ marginBottom: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input type="search" placeholder="Rechercher…" value={rech} onChange={(e) => setRech(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
        <Select value={cat} onChange={setCat} empty="Toutes les catégories" options={opts('cat_document')} />
      </div>
      {!data ? <Loading error={error} /> : liste.length === 0 ? <div className="card"><EmptyArt>Aucun document.</EmptyArt></div> : (
        <div className="card"><div className="table-wrap"><table className="t">
          <thead><tr><th>Document</th><th className="hide-mobile">Catégorie</th><th className="hide-mobile">Ajouté</th><th /></tr></thead>
          <tbody>
            {liste.map((d) => (
              <tr key={d.id}>
                <td><a href={ouvrir(d)} target="_blank" rel="noreferrer"><b>{d.fichier_nom ? '📄' : '🔗'} {d.titre}</b></a>
                  <div className="small muted">{[d.partenaire, d.projet, taille(d.taille)].filter(Boolean).join(' · ')}{d.confidentiel ? ' · 🔒 confidentiel' : ''}</div></td>
                <td className="hide-mobile"><Badge tone="gray">{label('cat_document', d.categorie)}</Badge></td>
                <td className="hide-mobile small">{date(d.created_at)}<div className="muted">{d.user_name}</div></td>
                <td>{w && <button className="icon-btn" title="Supprimer" onClick={() => confirm(`Supprimer « ${d.titre} » ?`) && run(() => api('documents/' + d.id, { method: 'DELETE' }), 'Supprimé').then(reload)}>🗑️</button>}</td>
              </tr>
            ))}
          </tbody>
        </table></div></div>
      )}
      {ajout && <AjoutDocument ctx={ctx} onClose={() => setAjout(false)} onSaved={() => { setAjout(false); reload(); }} />}
    </>
  );
}
