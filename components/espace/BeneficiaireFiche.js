import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { api, label, opts, date, datetime, money, today, waLink } from '../../lib/client';
import { ETAPES } from '../../lib/labels';
import { reduirePhoto } from '../../lib/photo';
import { useData, Loading, PageHead, Badge, Modal, Field, Select, run, toast } from '../ui';
import { BeneficiaireForm } from './Beneficiaires';

function Suivi({ b, onSaved, onClose }) {
  const [f, setF] = useState({ date_suivi: today(), type: 'visite', resume: '', prochaine_action: '', etape: b.etape });
  return (
    <Modal title="Nouveau suivi" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" disabled={!f.resume.trim()} onClick={() => run(() => api(`beneficiaires/${b.id}/suivis`, { method: 'POST', body: f }), 'Suivi enregistré').then(onSaved)}>Enregistrer</button></>}>
      <div className="form-grid">
        <Field label="Date"><input type="date" value={f.date_suivi} onChange={(e) => setF({ ...f, date_suivi: e.target.value })} /></Field>
        <Field label="Type"><Select value={f.type} onChange={(v) => setF({ ...f, type: v })} options={opts('type_suivi')} /></Field>
        <Field label="Ce qui a été fait, constaté, décidé" full><textarea rows={5} value={f.resume} onChange={(e) => setF({ ...f, resume: e.target.value })} /></Field>
        <Field label="Prochaine action" full><input value={f.prochaine_action} onChange={(e) => setF({ ...f, prochaine_action: e.target.value })} placeholder="Ex. : déposer le dossier NINEA avant le 15" /></Field>
        <Field label="Étape du parcours après ce suivi" full><Select value={f.etape} onChange={(v) => setF({ ...f, etape: v })} options={opts('etape')} /></Field>
      </div>
    </Modal>
  );
}

function Vitrine({ b, onSaved, onClose }) {
  const [f, setF] = useState({ vitrine_publiee: b.vitrine_publiee, vitrine_description: b.vitrine_description || '', vitrine_produits: b.vitrine_produits || '', vitrine_contact: b.vitrine_contact || b.telephone || '', vitrine_photo: b.vitrine_photo || null });
  async function photo(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setF({ ...f, vitrine_photo: await reduirePhoto(file, 1000) }); } catch { toast('Photo illisible', 'error'); }
  }
  return (
    <Modal wide title="Vitrine sur le site internet" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" onClick={() => run(() => api('beneficiaires/' + b.id, { method: 'PUT', body: f }), 'Vitrine enregistrée').then(onSaved)}>Enregistrer</button></>}>
      <p className="small muted" style={{ marginTop: 0 }}>Ce qui est écrit ici est public : il apparaît dans l'annuaire du site. Le nom de l'entreprise, le porteur, le secteur et la région s'affichent aussi. Aucune autre information de la fiche n'est publiée.</p>
      <div className="form-grid">
        <Field label="Présentation" full><textarea rows={4} value={f.vitrine_description} onChange={(e) => setF({ ...f, vitrine_description: e.target.value })} placeholder="Qui vous êtes, ce que vous faites, ce qui vous rend unique" /></Field>
        <Field label="Produits et services" full><textarea rows={3} value={f.vitrine_produits} onChange={(e) => setF({ ...f, vitrine_produits: e.target.value })} placeholder="Ex. : jus de bissap 1 L — 1 000 FCFA ; thiakry ; couscous de mil…" /></Field>
        <Field label="Contact public (téléphone WhatsApp ou e-mail)"><input value={f.vitrine_contact} onChange={(e) => setF({ ...f, vitrine_contact: e.target.value })} /></Field>
        <Field label="Afficher sur le site ?"><Select value={f.vitrine_publiee ? '1' : ''} onChange={(v) => setF({ ...f, vitrine_publiee: v === '1' })} options={[['', 'Non, pas encore'], ['1', 'Oui, publier dans l\'annuaire']]} /></Field>
        <Field label="Photo" full>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            {f.vitrine_photo && <img src={f.vitrine_photo} alt="" style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 10 }} />}
            <label className="btn small">📷 {f.vitrine_photo ? 'Changer' : 'Ajouter'}<input type="file" accept="image/*" onChange={photo} style={{ display: 'none' }} /></label>
            {f.vitrine_photo && <button className="btn small" onClick={() => setF({ ...f, vitrine_photo: null })}>Retirer</button>}
          </div>
        </Field>
      </div>
    </Modal>
  );
}

export default function BeneficiaireFiche({ ctx, id }) {
  const router = useRouter();
  const { data: b, error, reload } = useData(() => api('beneficiaires/' + id), [id]);
  const [modal, setModal] = useState(null);
  const [code, setCode] = useState(null);
  if (!b) return <Loading error={error} />;
  const w = ctx.canWrite('beneficiaires');
  const idx = ETAPES.indexOf(b.etape);
  const fermer = () => { setModal(null); reload(); };

  async function compte() {
    if (b.compte && !confirm('Donner un nouveau code provisoire ? L\'ancien mot de passe ne marchera plus.')) return;
    setCode(await run(() => api(`beneficiaires/${b.id}/compte`, { method: 'POST' })));
    reload();
  }
  async function supprimer() {
    if (!confirm(`Supprimer définitivement la fiche de ${b.nom_entreprise} et tout son suivi ?`)) return;
    await run(() => api('beneficiaires/' + b.id, { method: 'DELETE' }), 'Fiche supprimée');
    router.push('/espace/beneficiaires');
  }
  const messageCode = code && `Bonjour ${code.porteur.split(' ')[0]}, votre espace Suquali Africa est prêt.\nSite : ${window.location.origin}/connexion\nIdentifiant : ${code.login}\nCode provisoire : ${code.code}\nÀ la première connexion, vous choisirez votre mot de passe.`;

  return (
    <>
      <Link href="/espace/beneficiaires" className="small">← Bénéficiaires</Link>
      <PageHead title={b.nom_entreprise} sub={`${b.numero} · ${b.porteur} · suivi depuis le ${date(b.date_entree)}`}>
        {b.telephone && <a className="btn" target="_blank" rel="noreferrer" href={waLink(b.telephone, `Bonjour ${b.porteur.split(' ')[0]}, `)}>💬 WhatsApp</a>}
        {w && <button className="btn" onClick={() => setModal('edit')}>Modifier</button>}
        {w && <button className="btn primary" onClick={() => setModal('suivi')}>+ Suivi</button>}
      </PageHead>

      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div className="parcours">
          {ETAPES.map((e, i) => <div key={e} className={'parcours-step' + (i < idx ? ' done' : i === idx ? ' on' : '')}>{label('etape', e)}</div>)}
        </div>
      </div>

      <div className="two">
        <div className="grid">
          <div className="card">
            <div className="card-head"><h3>Suivi de l'accompagnement</h3>{w && <button className="btn small" onClick={() => setModal('suivi')}>+ Ajouter</button>}</div>
            {b.suivis.length === 0 ? <div className="empty">Aucun suivi enregistré. Commencez par le diagnostic.</div> : (
              <div className="timeline">
                {b.suivis.map((s) => (
                  <div key={s.id} className="tl-item">
                    <div className="small muted"><b>{date(s.date_suivi)}</b> · {label('type_suivi', s.type)} · {s.user_name}</div>
                    <div style={{ whiteSpace: 'pre-wrap', margin: '4px 0' }}>{s.resume}</div>
                    {s.prochaine_action && <div className="small">➡️ <b>Prochaine action :</b> {s.prochaine_action}</div>}
                    {w && <button className="link-btn small" onClick={() => confirm('Supprimer ce suivi ?') && run(() => api(`beneficiaires/${b.id}/suivis/${s.id}`, { method: 'DELETE' })).then(reload)}>Supprimer</button>}
                  </div>
                ))}
              </div>
            )}
          </div>
          {b.formations.length > 0 && (
            <div className="card">
              <div className="card-head"><h3>Formations suivies</h3></div>
              <div className="table-wrap"><table className="t"><tbody>
                {b.formations.map((f) => <tr key={f.id}><td>{f.titre}</td><td>{date(f.date_debut)}</td><td>{f.present === true ? <Badge tone="green">Présent</Badge> : f.present === false ? <Badge tone="red">Absent</Badge> : <Badge tone="gray">Inscrit</Badge>}</td></tr>)}
              </tbody></table></div>
            </div>
          )}
        </div>
        <div className="grid">
          <div className="card card-pad">
            <h3>Fiche</h3>
            <dl className="kv">
              <dt>Téléphone</dt><dd>{b.telephone || '—'}</dd>
              <dt>E-mail</dt><dd>{b.email || '—'}</dd>
              <dt>Profil</dt><dd>{[label('sexe', b.sexe), label('tranche_age', b.tranche_age)].filter(Boolean).join(' · ') || '—'}</dd>
              <dt>Secteur</dt><dd>{label('secteur', b.secteur)}</dd>
              <dt>Lieu</dt><dd>{[b.commune, label('region', b.region)].filter(Boolean).join(', ') || '—'}</dd>
              <dt>Statut</dt><dd>{b.formalise ? <Badge tone="green">{label('forme', b.forme_juridique)}{b.date_formalisation ? ' depuis le ' + date(b.date_formalisation) : ''}</Badge> : <Badge tone="gray">Informel</Badge>}</dd>
              <dt>NINEA / RCCM</dt><dd>{[b.ninea, b.rccm].filter(Boolean).join(' · ') || '—'}</dd>
              <dt>Emplois</dt><dd>{b.emplois_actuels} aujourd'hui ({b.emplois_depart} à l'entrée)</dd>
              <dt>Financement</dt><dd>{b.financement_obtenu ? money(b.montant_financement) : 'Pas encore'}</dd>
              <dt>Conseiller</dt><dd>{b.conseiller || 'Non affecté'}</dd>
            </dl>
            {b.notes && <><h4 style={{ marginBottom: 4 }}>Notes internes</h4><div className="small" style={{ whiteSpace: 'pre-wrap' }}>{b.notes}</div></>}
          </div>
          <div className="card card-pad">
            <h3>Vitrine sur le site {b.vitrine_publiee ? <Badge tone="green">En ligne</Badge> : <Badge tone="gray">Non publiée</Badge>}</h3>
            {b.vitrine_description ? <p className="small" style={{ whiteSpace: 'pre-wrap' }}>{b.vitrine_description}</p> : <p className="small muted">Pas encore de présentation.</p>}
            <div className="actions">
              {w && <button className="btn small" onClick={() => setModal('vitrine')}>Modifier la vitrine</button>}
              {b.vitrine_publiee && <a className="btn small" href={'/entreprises/' + b.id} target="_blank" rel="noreferrer">Voir sur le site ↗</a>}
            </div>
          </div>
          <div className="card card-pad">
            <h3>Espace de l'entrepreneur</h3>
            {b.compte ? (
              <p className="small">Compte {b.compte.active ? 'actif' : 'désactivé'} · identifiant <b className="mono">{b.compte.login}</b>
                {b.compte.doit_changer ? ' · première connexion en attente' : b.compte.last_login ? ` · dernière connexion ${datetime(b.compte.last_login)}` : ''}</p>
            ) : <p className="small muted">L'entrepreneur peut avoir son propre accès : réseau, formations, ressources et sa vitrine.</p>}
            {w && (
              <div className="actions">
                <button className="btn small primary" onClick={compte}>{b.compte ? 'Nouveau code provisoire' : 'Créer son accès'}</button>
                {b.compte?.active && <button className="btn small" onClick={() => confirm('Désactiver cet accès ?') && run(() => api(`beneficiaires/${b.id}/compte`, { method: 'DELETE' }), 'Accès désactivé').then(reload)}>Désactiver</button>}
              </div>
            )}
          </div>
          {['admin', 'direction'].includes(ctx.role) && <button className="btn small danger" onClick={supprimer}>Supprimer la fiche</button>}
        </div>
      </div>

      {modal === 'edit' && <BeneficiaireForm initial={b} onClose={() => setModal(null)} onSaved={fermer} />}
      {modal === 'suivi' && <Suivi b={b} onClose={() => setModal(null)} onSaved={fermer} />}
      {modal === 'vitrine' && <Vitrine b={b} onClose={() => setModal(null)} onSaved={fermer} />}
      {code && (
        <Modal title="Accès de l'entrepreneur" onClose={() => setCode(null)}
          footer={<><button className="btn" onClick={() => setCode(null)}>Fermer</button><a className="btn primary" target="_blank" rel="noreferrer" href={waLink(code.telephone, messageCode)}>💬 Envoyer sur WhatsApp</a></>}>
          <p>Identifiant : <b className="mono">{code.login}</b></p>
          <p>Code provisoire : <b className="mono" style={{ fontSize: 22 }}>{code.code}</b></p>
          <p className="small muted">Ce code ne s'affichera plus. Envoyez-le maintenant à l'entrepreneur : il choisira son mot de passe à la première connexion.</p>
        </Modal>
      )}
    </>
  );
}
