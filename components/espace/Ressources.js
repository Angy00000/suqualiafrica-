import { useState } from 'react';
import { api, label, opts } from '../../lib/client';
import { useData, Loading, PageHead, Badge, EmptyArt, Modal, Field, Select, run } from '../ui';

function Form({ initial, onClose, onSaved }) {
  const [f, setF] = useState({ titre: '', categorie: 'guide', description: '', lien: '', publique: false, ...initial });
  return (
    <Modal title={initial?.id ? 'Modifier la ressource' : 'Nouvelle ressource'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" onClick={() => run(() => api(initial?.id ? 'ressources/' + initial.id : 'ressources', { method: initial?.id ? 'PUT' : 'POST', body: f }), 'Enregistré').then(onSaved)}>Enregistrer</button></>}>
      <div className="form-grid">
        <Field label="Titre *" full><input value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} /></Field>
        <Field label="Catégorie"><Select value={f.categorie} onChange={(v) => setF({ ...f, categorie: v })} options={opts('cat_ressource')} /></Field>
        <Field label="Visible"><Select value={f.publique ? '1' : ''} onChange={(v) => setF({ ...f, publique: v === '1' })} options={[['', 'Espace membres seulement'], ['1', 'Aussi sur le site (page Formations)']]} /></Field>
        <Field label="Lien (Google Drive, YouTube, site…)" full hint="Mettez le document en ligne puis collez son lien de partage."><input value={f.lien || ''} onChange={(e) => setF({ ...f, lien: e.target.value })} placeholder="https://…" /></Field>
        <Field label="Description" full><textarea rows={3} value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

export default function Ressources({ ctx }) {
  const { data, error, reload } = useData(() => api('ressources'));
  const [form, setForm] = useState(null);
  const w = ctx.canWrite('ressources');
  return (
    <>
      <PageHead title="Ressources" sub="Guides, modèles et liens utiles pour les entrepreneurs">
        {w && <button className="btn primary" onClick={() => setForm({})}>+ Ajouter</button>}
      </PageHead>
      {!data ? <Loading error={error} /> : data.length === 0 ? <div className="card"><EmptyArt>Aucune ressource pour le moment.</EmptyArt></div> : (
        <div className="grid">
          {data.map((r) => (
            <div key={r.id} className="card card-pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <div><Badge tone="amber">{label('cat_ressource', r.categorie)}</Badge> <b style={{ marginLeft: 6 }}>{r.titre}</b></div>
                {w && r.publique && <Badge tone="green">🌐 Sur le site</Badge>}
              </div>
              {r.description && <p className="small" style={{ whiteSpace: 'pre-wrap' }}>{r.description}</p>}
              <div className="actions">
                {r.lien && <a className="btn small primary" href={r.lien} target="_blank" rel="noreferrer">Ouvrir ↗</a>}
                {w && <button className="btn small" onClick={() => setForm(r)}>Modifier</button>}
                {w && <button className="btn small" onClick={() => confirm('Supprimer cette ressource ?') && run(() => api('ressources/' + r.id, { method: 'DELETE' })).then(reload)}>Supprimer</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      {form && <Form initial={form} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
    </>
  );
}
