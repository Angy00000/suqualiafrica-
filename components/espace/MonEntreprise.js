import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, label, date, waLink } from '../../lib/client';
import { ETAPES } from '../../lib/labels';
import { reduirePhoto } from '../../lib/photo';
import { useData, Loading, PageHead, Badge, Field, run, toast } from '../ui';

// Espace de l'entrepreneur accompagné
export default function MonEntreprise() {
  const { data: b, error, reload } = useData(() => api('mon'));
  const [v, setV] = useState(null);
  useEffect(() => {
    if (b) setV({ vitrine_description: b.vitrine_description || '', vitrine_produits: b.vitrine_produits || '', vitrine_contact: b.vitrine_contact || b.telephone || '', email: b.email || '', vitrine_photo: b.vitrine_photo || null });
  }, [b]);
  if (!b || !v) return <Loading error={error} />;
  const idx = ETAPES.indexOf(b.etape);
  async function photo(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setV({ ...v, vitrine_photo: await reduirePhoto(file, 1000) }); } catch { toast('Photo illisible', 'error'); }
  }
  return (
    <>
      <PageHead title={b.nom_entreprise} sub={`${label('secteur', b.secteur)} · accompagné depuis le ${date(b.date_entree)}`} />
      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <h3>Mon parcours</h3>
        <div className="parcours">
          {ETAPES.map((e, i) => <div key={e} className={'parcours-step' + (i < idx ? ' done' : i === idx ? ' on' : '')}>{label('etape', e)}</div>)}
        </div>
      </div>
      <div className="two">
        <div className="grid">
          <div className="card card-pad">
            <h3>Ma vitrine sur le site {b.vitrine_publiee ? <Badge tone="green">En ligne</Badge> : <Badge tone="gray">Pas encore en ligne</Badge>}</h3>
            <p className="small muted">Présentez votre entreprise et vos produits. L'équipe Suquali met votre vitrine en ligne dans l'annuaire du site.</p>
            <Field label="Présentation"><textarea rows={4} value={v.vitrine_description} onChange={(e) => setV({ ...v, vitrine_description: e.target.value })} /></Field>
            <div style={{ height: 10 }} />
            <Field label="Produits et services (avec les prix si vous voulez)"><textarea rows={3} value={v.vitrine_produits} onChange={(e) => setV({ ...v, vitrine_produits: e.target.value })} /></Field>
            <div style={{ height: 10 }} />
            <Field label="Contact public (WhatsApp ou e-mail)"><input value={v.vitrine_contact} onChange={(e) => setV({ ...v, vitrine_contact: e.target.value })} /></Field>
            <div style={{ height: 10 }} />
            <Field label="Photo">
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                {v.vitrine_photo && <img src={v.vitrine_photo} alt="" style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 10 }} />}
                <label className="btn small">📷 {v.vitrine_photo ? 'Changer' : 'Ajouter'}<input type="file" accept="image/*" onChange={photo} style={{ display: 'none' }} /></label>
              </div>
            </Field>
            <div className="actions" style={{ marginTop: 14 }}>
              <button className="btn primary" onClick={() => run(() => api('mon', { method: 'PUT', body: v }), 'Vitrine enregistrée').then(reload)}>Enregistrer</button>
              {b.vitrine_publiee && <a className="btn" href={'/entreprises/' + b.id} target="_blank" rel="noreferrer">Voir sur le site ↗</a>}
            </div>
          </div>
        </div>
        <div className="grid">
          <div className="card card-pad">
            <h3>Mon conseiller</h3>
            {b.conseiller ? (
              <>
                <p><b>{b.conseiller}</b></p>
                {b.conseiller_tel && <a className="btn small" target="_blank" rel="noreferrer" href={waLink(b.conseiller_tel, `Bonjour ${b.conseiller.split(' ')[0]}, c'est ${b.porteur} (${b.nom_entreprise}). `)}>💬 Écrire sur WhatsApp</a>}
              </>
            ) : <p className="small muted">Un conseiller vous sera bientôt affecté.</p>}
          </div>
          <div className="card card-pad">
            <h3>Mes rendez-vous de suivi</h3>
            {b.suivis.length === 0 ? <p className="small muted">Pas encore de suivi enregistré.</p> : (
              <ul className="small" style={{ paddingLeft: 18, margin: 0 }}>
                {b.suivis.map((s) => <li key={s.id} style={{ marginBottom: 6 }}><b>{date(s.date_suivi)}</b> · {label('type_suivi', s.type)}{s.prochaine_action ? <> — ➡️ {s.prochaine_action}</> : null}</li>)}
              </ul>
            )}
          </div>
          <div className="card card-pad">
            <h3>Mes formations</h3>
            {b.formations.length === 0 ? <p className="small muted">Aucune pour le moment. <Link href="/espace/formations">Voir les prochaines formations</Link></p> : (
              <ul className="small" style={{ paddingLeft: 18, margin: 0 }}>
                {b.formations.map((f, i) => <li key={i}>{f.titre} · {date(f.date_debut)}{f.present === true ? ' ✓' : ''}</li>)}
              </ul>
            )}
          </div>
          <div className="card card-pad small">
            <h3>Mon entreprise</h3>
            <p>Statut : <b>{b.formalise ? label('forme', b.forme_juridique) : 'Pas encore formalisée'}</b></p>
            {b.ninea && <p>NINEA : {b.ninea}</p>}
            {b.rccm && <p>RCCM : {b.rccm}</p>}
            <p className="muted">Une information est fausse ? Prévenez votre conseiller.</p>
          </div>
        </div>
      </div>
    </>
  );
}
