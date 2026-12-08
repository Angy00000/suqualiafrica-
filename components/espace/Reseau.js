import { useState } from 'react';
import { useRouter } from 'next/router';
import { api } from '../../lib/client';
import { reduirePhoto } from '../../lib/photo';
import { useData, Loading, PageHead, Badge, Field, Select, run, toast, EmptyArt } from '../ui';

export const TYPES_POST = {
  info: ['Information', '📢', 'gray'], formation: ['Formation', '🎓', 'blue'], opportunite: ['Opportunité', '💡', 'amber'],
  produit: ['Produit', '🛍️', 'green'], question: ['Question', '❓', 'blue'], evenement: ['Événement', '📅', 'blue'], reussite: ['Réussite', '🏆', 'amber'],
};

function quand(d) {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `il y a ${Math.floor(s / 86400)} j`;
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}
const initiales = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('');

function Composer({ ctx, onPosted }) {
  const moderateur = ctx.canWrite('moderation');
  const [ouvert, setOuvert] = useState(false);
  const [f, setF] = useState({ type: 'info', titre: '', contenu: '', public: false });
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  async function ajouter(e) {
    const files = [...(e.target.files || [])].slice(0, 4 - photos.length);
    e.target.value = '';
    try { const r = await Promise.all(files.map((x) => reduirePhoto(x))); setPhotos((p) => [...p, ...r].slice(0, 4)); } catch { toast('Photo illisible', 'error'); }
  }
  async function publier() {
    setBusy(true);
    try {
      await run(() => api('reseau', { method: 'POST', body: { ...f, photos } }), moderateur ? 'Publié' : "Envoyé à l'équipe Suquali pour validation");
      setF({ type: 'info', titre: '', contenu: '', public: false }); setPhotos([]); setOuvert(false); onPosted();
    } catch { /* affiché */ }
    setBusy(false);
  }
  if (!ouvert) {
    return (
      <div className="card composer-closed" onClick={() => setOuvert(true)}>
        <div className="avatar">{initiales(ctx.me.user.name)}</div>
        <div className="composer-fake">Partager une information, un produit, une réussite, une question…</div>
        <span className="btn small primary">Publier</span>
      </div>
    );
  }
  return (
    <div className="card card-pad" style={{ marginBottom: 16 }}>
      <div className="form-grid">
        <Field label="Type"><Select value={f.type} onChange={(v) => setF({ ...f, type: v })} options={Object.entries(TYPES_POST).map(([k, v]) => [k, `${v[1]} ${v[0]}`])} /></Field>
        <Field label="Titre (facultatif)"><input value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} /></Field>
        <Field label="Message" full><textarea autoFocus rows={4} value={f.contenu} onChange={(e) => setF({ ...f, contenu: e.target.value })} /></Field>
        {moderateur && <Field label="Visibilité" full><Select value={f.public ? '1' : ''} onChange={(v) => setF({ ...f, public: v === '1' })} options={[['', 'Réseau interne seulement'], ['1', 'Réseau et page Actualités du site']]} /></Field>}
      </div>
      {photos.length > 0 && (
        <div className="post-photos" style={{ marginTop: 10 }}>
          {photos.map((p, i) => (
            <div key={i} style={{ position: 'relative' }}>
              <img src={p} alt="" />
              <button className="icon-btn" style={{ position: 'absolute', top: 4, right: 4, background: '#fff' }} onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
        </div>
      )}
      <div className="actions" style={{ marginTop: 12, justifyContent: 'space-between' }}>
        <label className="btn" style={{ cursor: photos.length >= 4 ? 'not-allowed' : 'pointer' }}>
          📷 Photo{photos.length ? ` (${photos.length}/4)` : ''}
          <input type="file" accept="image/*" multiple onChange={ajouter} style={{ display: 'none' }} disabled={photos.length >= 4} />
        </label>
        <div className="actions">
          <button className="btn" onClick={() => setOuvert(false)}>Annuler</button>
          <button className="btn primary" disabled={busy || !f.contenu.trim()} onClick={publier}>{busy ? 'Envoi…' : moderateur ? 'Publier' : 'Envoyer'}</button>
        </div>
      </div>
      {!moderateur && <p className="small muted" style={{ marginBottom: 0 }}>Votre publication sera visible par tout le réseau après validation par l'équipe Suquali.</p>}
    </div>
  );
}

function Post({ ctx, p, reload }) {
  const moderateur = ctx.canWrite('moderation');
  const [txt, setTxt] = useState('');
  const [voir, setVoir] = useState(false);
  const t = TYPES_POST[p.type] || TYPES_POST.info;
  const coms = p.commentaires || [];
  const maj = (body, ok) => run(() => api('reseau/' + p.id, { method: 'PUT', body }), ok).then(reload);
  async function commenter() {
    if (!txt.trim()) return;
    await run(() => api(`reseau/${p.id}/commentaires`, { method: 'POST', body: { contenu: txt } }));
    setTxt(''); setVoir(true); reload();
  }
  return (
    <div className={'card post' + (p.epingle ? ' pinned' : '')}>
      <div className="post-head">
        <div className="avatar">{initiales(p.auteur_nom)}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="strong">{p.auteur_nom}</div>
          <div className="small muted">{p.auteur_entreprise || 'Équipe Suquali Africa'} · {quand(p.created_at)}</div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {p.epingle && <Badge tone="amber">📌 Épinglé</Badge>}
          {p.public && p.statut === 'publie' && <Badge tone="green">🌐 Sur le site</Badge>}
          <Badge tone={t[2]}>{t[1]} {t[0]}</Badge>
        </div>
      </div>
      {p.statut === 'a_valider' && <div className="post-status amber">⏳ En attente de validation par l'équipe Suquali</div>}
      {p.statut === 'refuse' && <div className="post-status red">❌ Non publiée</div>}
      {p.titre && <div className="post-title">{p.titre}</div>}
      <div className="post-body">{p.contenu}</div>
      {p.photos?.length > 0 && <div className={'post-photos n' + Math.min(p.photos.length, 4)}>{p.photos.map((src, i) => <img key={i} src={src} alt="" loading="lazy" />)}</div>}
      {p.statut === 'a_valider' && moderateur && (
        <div className="actions" style={{ marginTop: 12 }}>
          <button className="btn primary" onClick={() => maj({ statut: 'publie' }, 'Publication validée')}>✓ Valider</button>
          <button className="btn" onClick={() => maj({ statut: 'publie', public: true }, 'Validée et mise sur le site')}>✓ Valider et mettre sur le site</button>
          <button className="btn danger" onClick={() => maj({ statut: 'refuse' }, 'Publication refusée')}>Refuser</button>
        </div>
      )}
      {p.statut === 'publie' && (
        <div className="post-bar">
          <button className="post-btn" onClick={() => setVoir(!voir)}>💬 {coms.length > 0 ? coms.length : ''} Commenter</button>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
            {moderateur && <button className="post-btn" title={p.public ? 'Retirer du site' : 'Mettre sur le site'} onClick={() => maj({ public: !p.public }, p.public ? 'Retirée du site' : 'Visible sur le site')}>🌐</button>}
            {moderateur && <button className="post-btn" title={p.epingle ? 'Désépingler' : 'Épingler'} onClick={() => maj({ epingle: !p.epingle })}>📌</button>}
            {(moderateur || p.mien) && <button className="post-btn" title="Supprimer" onClick={() => confirm('Supprimer cette publication ?') && run(() => api('reseau/' + p.id, { method: 'DELETE' }), 'Supprimée').then(reload)}>🗑️</button>}
          </div>
        </div>
      )}
      {p.statut !== 'publie' && (p.mien || moderateur) && <div style={{ marginTop: 8, textAlign: 'right' }}><button className="btn small" onClick={() => run(() => api('reseau/' + p.id, { method: 'DELETE' })).then(reload)}>Supprimer</button></div>}
      {p.statut === 'publie' && (voir || coms.length > 0) && (
        <div className="post-coms">
          {(voir ? coms : coms.slice(-2)).map((c) => (
            <div key={c.id} className="com">
              <div className="avatar sm">{initiales(c.auteur_nom)}</div>
              <div className="com-bubble">
                <div className="small"><b>{c.auteur_nom}</b> <span className="muted">· {quand(c.created_at)}</span></div>
                <div style={{ whiteSpace: 'pre-wrap' }}>{c.contenu}</div>
              </div>
              {(moderateur || c.auteur_id === ctx.me.user.id) && <button className="icon-btn" style={{ fontSize: 13 }} onClick={() => run(() => api(`reseau/${p.id}/commentaires`, { method: 'DELETE', params: { cid: c.id } })).then(reload)}>✕</button>}
            </div>
          ))}
          {voir && ctx.canWrite('reseau') && (
            <div className="com">
              <div className="avatar sm">{initiales(ctx.me.user.name)}</div>
              <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Écrire un commentaire…" onKeyDown={(e) => e.key === 'Enter' && commenter()} />
              <button className="btn small primary" disabled={!txt.trim()} onClick={commenter}>Envoyer</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Reseau({ ctx }) {
  const router = useRouter();
  const moderateur = ctx.canWrite('moderation');
  const filtre = moderateur && ['a_valider', 'public'].includes(router.query.filtre) ? router.query.filtre : '';
  const { data, error, reload } = useData(() => api('reseau', { params: { filtre } }), [filtre]);
  const aller = (f) => router.push({ pathname: router.pathname, query: { ...router.query, filtre: f } }, undefined, { shallow: true });
  return (
    <div style={{ maxWidth: 760 }}>
      <PageHead title="Réseau Suquali" sub="Les entrepreneurs accompagnés et l'équipe, au même endroit" />
      {moderateur && (
        <div className="tabs">
          <a href="#" className={!filtre ? 'on' : ''} onClick={(e) => { e.preventDefault(); aller(''); }}>Fil</a>
          <a href="#" className={filtre === 'a_valider' ? 'on' : ''} onClick={(e) => { e.preventDefault(); aller('a_valider'); }}>À valider</a>
          <a href="#" className={filtre === 'public' ? 'on' : ''} onClick={(e) => { e.preventDefault(); aller('public'); }}>Sur le site</a>
        </div>
      )}
      {!filtre && ctx.canWrite('reseau') && <Composer ctx={ctx} onPosted={reload} />}
      {!data ? <Loading error={error} /> : data.length === 0 ? (
        <div className="card"><EmptyArt>{filtre === 'a_valider' ? 'Rien à valider pour le moment.' : 'Le réseau est encore calme. Lancez la conversation !'}</EmptyArt></div>
      ) : data.map((p) => <Post key={p.id} ctx={ctx} p={p} reload={reload} />)}
    </div>
  );
}
