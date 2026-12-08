import { useState } from 'react';
import { useRouter } from 'next/router';
import { api, date, today, label, opts } from '../../lib/client';
import { useData, Loading, PageHead, Badge, Modal, Field, Select, run, EmptyArt } from '../ui';

const TON_PRIO = { basse: 'gray', normale: 'blue', haute: 'red' };

export function TacheForm({ initial, onClose, onSaved }) {
  const [f, setF] = useState({ titre: '', description: '', responsable_id: '', echeance: '', priorite: 'normale', statut: 'a_faire', projet_id: '', ...initial });
  const { data: equipe } = useData(() => api('taches/equipe'));
  const { data: projets } = useData(() => api('projets').catch(() => []));
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  return (
    <Modal title={initial?.id ? 'Modifier la tâche' : 'Nouvelle tâche'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" disabled={!f.titre.trim()} onClick={() => run(() => api(initial?.id ? 'taches/' + initial.id : 'taches', { method: initial?.id ? 'PUT' : 'POST', body: f }), 'Tâche enregistrée').then(onSaved)}>Enregistrer</button></>}>
      <div className="form-grid">
        <Field label="Tâche *" full><input autoFocus value={f.titre} onChange={set('titre')} placeholder="Ex. : déposer les statuts à la préfecture" /></Field>
        <Field label="Responsable"><Select value={f.responsable_id || ''} onChange={set('responsable_id')} empty="Personne" options={(equipe || []).map((u) => [String(u.id), u.name])} /></Field>
        <Field label="Échéance"><input type="date" value={f.echeance || ''} onChange={set('echeance')} /></Field>
        <Field label="Priorité"><Select value={f.priorite} onChange={set('priorite')} options={opts('priorite')} /></Field>
        <Field label="Statut"><Select value={f.statut} onChange={set('statut')} options={opts('statut_tache')} /></Field>
        <Field label="Projet" full><Select value={f.projet_id || ''} onChange={set('projet_id')} empty="Aucun" options={(projets || []).map((p) => [String(p.id), p.titre])} /></Field>
        <Field label="Détails" full><textarea rows={3} value={f.description || ''} onChange={set('description')} /></Field>
      </div>
    </Modal>
  );
}

export function LigneTache({ t, ctx, onChange, onEdit }) {
  const retard = t.statut !== 'termine' && t.echeance && t.echeance < today();
  const fait = t.statut === 'termine';
  const w = ctx.canWrite('taches');
  return (
    <div className="tache">
      <input type="checkbox" checked={fait} disabled={!w} onChange={() => run(() => api('taches/' + t.id, { method: 'PUT', body: { statut: fait ? 'a_faire' : 'termine' } })).then(onChange)} />
      <div style={{ flex: 1, minWidth: 0, cursor: onEdit ? 'pointer' : 'default' }} onClick={() => onEdit && onEdit(t)}>
        <div style={{ textDecoration: fait ? 'line-through' : 'none', color: fait ? 'var(--ink-3)' : 'inherit', fontWeight: 600 }}>{t.titre}</div>
        <div className="small muted">{[t.responsable, t.projet, t.echeance && (retard ? '⚠️ en retard, ' : '') + 'pour le ' + date(t.echeance)].filter(Boolean).join(' · ')}</div>
      </div>
      {t.statut === 'en_cours' && <Badge tone="blue">En cours</Badge>}
      {!fait && t.priorite !== 'normale' && <Badge tone={TON_PRIO[t.priorite]}>{label('priorite', t.priorite)}</Badge>}
    </div>
  );
}

function Reunions({ ctx }) {
  const { data, error, reload } = useData(() => api('reunions'));
  const [form, setForm] = useState(null);
  const [voir, setVoir] = useState(null);
  return (
    <>
      <div className="actions" style={{ marginBottom: 12 }}><button className="btn primary" onClick={() => setForm({ date_reunion: today() })}>+ Réunion</button></div>
      {!data ? <Loading error={error} /> : data.length === 0 ? <div className="card"><EmptyArt>Aucune réunion enregistrée.</EmptyArt></div> : (
        <div className="grid">
          {data.map((r) => (
            <div key={r.id} className="card card-pad" style={{ cursor: 'pointer' }} onClick={() => setVoir(r)}>
              <b>{r.titre}</b><div className="small muted">{date(r.date_reunion)}{r.heure ? ' · ' + r.heure : ''}{r.lieu ? ' · ' + r.lieu : ''}</div>
              <div className="actions" style={{ marginTop: 6 }}>{r.compte_rendu ? <Badge tone="green">PV rédigé</Badge> : <Badge tone="amber">PV à rédiger</Badge>}</div>
            </div>
          ))}
        </div>
      )}
      {voir && (
        <Modal wide title={voir.titre} onClose={() => setVoir(null)}
          footer={<><button className="btn" onClick={() => window.print()}>🖨 Imprimer</button><button className="btn primary" onClick={() => { setForm(voir); setVoir(null); }}>Modifier</button></>}>
          <p className="small muted">{date(voir.date_reunion)}{voir.heure ? ' · ' + voir.heure : ''}{voir.lieu ? ' · ' + voir.lieu : ''}</p>
          {[['Participants', voir.participants], ['Ordre du jour', voir.ordre_du_jour], ['Compte rendu', voir.compte_rendu], ['Décisions', voir.decisions]].filter(([, v]) => v).map(([l, v]) => (
            <div key={l} style={{ marginBottom: 14 }}><h4 style={{ margin: '0 0 4px' }}>{l}</h4><div style={{ whiteSpace: 'pre-wrap' }}>{v}</div></div>
          ))}
        </Modal>
      )}
      {form && (
        <Modal wide title={form.id ? 'Modifier la réunion' : 'Nouvelle réunion'} onClose={() => setForm(null)}
          footer={<>
            {form.id && ['admin', 'direction'].includes(ctx.role) && <button className="btn danger" onClick={() => confirm('Supprimer cette réunion ?') && run(() => api('reunions/' + form.id, { method: 'DELETE' })).then(() => { setForm(null); reload(); })}>Supprimer</button>}
            <button className="btn" onClick={() => setForm(null)}>Annuler</button>
            <button className="btn primary" onClick={() => run(() => api(form.id ? 'reunions/' + form.id : 'reunions', { method: form.id ? 'PUT' : 'POST', body: form }), 'Réunion enregistrée').then(() => { setForm(null); reload(); })}>Enregistrer</button>
          </>}>
          <div className="form-grid">
            <Field label="Titre *" full><input value={form.titre || ''} onChange={(e) => setForm({ ...form, titre: e.target.value })} placeholder="Ex. : réunion de l'équipe fondatrice" /></Field>
            <Field label="Date *"><input type="date" value={form.date_reunion || ''} onChange={(e) => setForm({ ...form, date_reunion: e.target.value })} /></Field>
            <Field label="Heure"><input value={form.heure || ''} onChange={(e) => setForm({ ...form, heure: e.target.value })} /></Field>
            <Field label="Lieu" full><input value={form.lieu || ''} onChange={(e) => setForm({ ...form, lieu: e.target.value })} /></Field>
            <Field label="Participants" full><textarea rows={2} value={form.participants || ''} onChange={(e) => setForm({ ...form, participants: e.target.value })} /></Field>
            <Field label="Ordre du jour" full><textarea rows={3} value={form.ordre_du_jour || ''} onChange={(e) => setForm({ ...form, ordre_du_jour: e.target.value })} /></Field>
            <Field label="Compte rendu" full><textarea rows={6} value={form.compte_rendu || ''} onChange={(e) => setForm({ ...form, compte_rendu: e.target.value })} /></Field>
            <Field label="Décisions prises" full><textarea rows={3} value={form.decisions || ''} onChange={(e) => setForm({ ...form, decisions: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}

export default function Taches({ ctx }) {
  const router = useRouter();
  const vue = ['toutes', 'reunions'].includes(router.query.vue) ? router.query.vue : 'mes';
  const { data, error, reload } = useData(() => (vue === 'reunions' ? Promise.resolve([]) : api('taches', { params: { mes: vue === 'mes' ? '1' : '' } })), [vue]);
  const [form, setForm] = useState(null);
  const aller = (v) => router.push({ pathname: router.pathname, query: { ...router.query, vue: v } }, undefined, { shallow: true });
  const groupes = data ? [['en_cours', 'En cours'], ['a_faire', 'À faire'], ['termine', 'Terminées']].map(([k, l]) => [l, data.filter((t) => t.statut === k)]) : [];
  return (
    <>
      <PageHead title="Équipe et tâches" sub="Qui fait quoi, pour quand, et les réunions de l'équipe">
        {vue !== 'reunions' && <button className="btn primary" onClick={() => setForm({})}>+ Tâche</button>}
      </PageHead>
      <div className="tabs">
        <a href="#" className={vue === 'mes' ? 'on' : ''} onClick={(e) => { e.preventDefault(); aller('mes'); }}>Mes tâches</a>
        <a href="#" className={vue === 'toutes' ? 'on' : ''} onClick={(e) => { e.preventDefault(); aller('toutes'); }}>Toute l'équipe</a>
        <a href="#" className={vue === 'reunions' ? 'on' : ''} onClick={(e) => { e.preventDefault(); aller('reunions'); }}>Réunions et PV</a>
      </div>
      {vue === 'reunions' ? <Reunions ctx={ctx} /> : !data ? <Loading error={error} /> : data.length === 0 ? (
        <div className="card"><EmptyArt>{vue === 'mes' ? 'Aucune tâche ne vous est confiée.' : "Aucune tâche pour l'équipe."}</EmptyArt></div>
      ) : (
        <div className="grid">
          {groupes.filter(([, l]) => l.length).map(([titre, liste]) => (
            <div key={titre} className="card">
              <div className="card-head"><h3>{titre} ({liste.length})</h3></div>
              <div style={{ padding: '0 12px 12px' }}>{liste.slice(0, titre === 'Terminées' ? 20 : 500).map((t) => <LigneTache key={t.id} t={t} ctx={ctx} onChange={reload} onEdit={(x) => setForm(x)} />)}</div>
            </div>
          ))}
        </div>
      )}
      {form && (
        <TacheForm initial={form.id ? { ...form, responsable_id: form.responsable_id ? String(form.responsable_id) : '', projet_id: form.projet_id ? String(form.projet_id) : '' } : form}
          onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />
      )}
    </>
  );
}
