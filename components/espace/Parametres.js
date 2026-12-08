import { useEffect, useState } from 'react';
import { api } from '../../lib/client';
import { useData, Loading, PageHead, Field, run } from '../ui';

const CHAMPS = [
  ['slogan', 'Slogan'], ['adresse', 'Adresse'], ['telephone', 'Téléphone'], ['whatsapp', 'Numéro WhatsApp'], ['email', 'E-mail'],
  ['facebook', 'Page Facebook (lien)'], ['linkedin', 'LinkedIn (lien)'], ['instagram', 'Instagram (lien)'], ['tiktok', 'TikTok (lien)'],
];

export default function Parametres() {
  const { data, error } = useData(() => api('settings'));
  const [f, setF] = useState(null);
  useEffect(() => { if (data) setF(data); }, [data]);
  if (!f) return <Loading error={error} />;
  return (
    <>
      <PageHead title="Site et paramètres" sub="Les coordonnées affichées sur le site internet (pied de page et page Contact)">
        <a className="btn" href="/" target="_blank" rel="noreferrer">Voir le site ↗</a>
      </PageHead>
      <div className="card card-pad" style={{ maxWidth: 720 }}>
        <div className="form-grid">
          {CHAMPS.map(([k, l]) => <Field key={k} label={l} full={k === 'slogan' || k === 'adresse'}><input value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder={k.match(/facebook|linkedin|instagram|tiktok/) ? 'https://…' : ''} /></Field>)}
        </div>
        <button className="btn primary" style={{ marginTop: 16 }} onClick={() => run(() => api('settings', { method: 'PUT', body: f }), 'Paramètres enregistrés')}>Enregistrer</button>
        <p className="small muted">Le site se met à jour dans les deux minutes qui suivent.</p>
      </div>
    </>
  );
}
