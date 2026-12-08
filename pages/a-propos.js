import Link from 'next/link';
import SiteLayout from '../components/SiteLayout';
import { reglagesSite, json } from '../lib/public';

export async function getServerSideProps({ res }) {
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  return { props: json({ reglages: await reglagesSite() }) };
}

const VALEURS = [
  ['Solidarité', 'On grandit ensemble, et chaque entrepreneur accompagné aide à son tour les autres.'],
  ['Proximité', 'On part de la réalité des gens, sur le terrain et dans leur langue.'],
  ['Rigueur', 'Des méthodes simples, mais un travail sérieux et des résultats mesurés.'],
  ['Intégrité', 'Honnêteté, transparence et respect de la parole donnée.'],
  ['Durabilité', 'Produire mieux, transformer sur place, préserver les ressources.'],
];

const PRINCIPES = [
  'Partir des besoins réels : chaque accompagnement commence par un diagnostic fait avec l\'entrepreneur.',
  'Donner la priorité aux femmes, aux jeunes et aux zones peu servies.',
  'Rendre autonome : notre but est que l\'entreprise puisse se passer de nous.',
  'Agir avec les acteurs locaux : mairies, services de l\'État, organisations communautaires.',
  'Mesurer pour progresser : nous suivons les résultats de chaque accompagnement.',
  'Rester accessible : nos tarifs et nos méthodes s\'adaptent aux moyens de chacun.',
];

export default function APropos({ reglages }) {
  return (
    <SiteLayout title="Qui sommes-nous" reglages={reglages}>
      <section className="s-page-head">
        <div className="site-wrap">
          <h1>Qui sommes-nous</h1>
          <p>Une organisation africaine de développement, née à Dakar, qui fait grandir les petites entreprises pour faire avancer le pays.</p>
        </div>
      </section>
      <section className="s-section">
        <div className="site-wrap s-two">
          <div>
            <h2 className="s-h2">Notre conviction</h2>
            <p>Quand beaucoup d'entreprises se développent, le pays se développe naturellement. Pourtant, au Sénégal, la grande majorité des activités restent informelles : comptes tenus à la main, prix fixés au hasard, accès au crédit presque impossible.</p>
            <p>Suquali Africa va chercher les entrepreneurs là où ils sont et les accompagne pas à pas, jusqu'à ce que leur entreprise soit solide, reconnue et capable de grandir seule.</p>
          </div>
          <div className="s-vm">
            <div><h3>Notre vision</h3><p>Une Afrique où chaque initiative peut devenir une entreprise solide, qui crée des emplois et de la richesse pour son pays.</p></div>
            <div><h3>Notre mission</h3><p>Accompagner les entreprises et initiatives informelles, en priorité celles des femmes et des jeunes, vers la formalisation, la rentabilité et une croissance durable.</p></div>
          </div>
        </div>
      </section>
      <section className="s-section alt">
        <div className="site-wrap">
          <h2 className="s-h2">Nos valeurs</h2>
          <div className="s-cards5">
            {VALEURS.map(([t, d]) => <div key={t} className="s-card"><h3>{t}</h3><p>{d}</p></div>)}
          </div>
        </div>
      </section>
      <section className="s-section">
        <div className="site-wrap">
          <h2 className="s-h2">Nos principes d'intervention</h2>
          <ol className="s-liste">{PRINCIPES.map((p) => <li key={p}>{p}</li>)}</ol>
        </div>
      </section>
      <section className="s-section alt">
        <div className="site-wrap">
          <h2 className="s-h2">Notre ambition</h2>
          <p>Nous commençons au Sénégal, dans la région de Dakar, pour prouver que notre modèle fonctionne. Nous l'étendrons ensuite aux autres régions, puis aux pays d'Afrique de l'Ouest qui font face au même défi de l'informel.</p>
          <p>Nos actions contribuent aux Objectifs de développement durable : pas de pauvreté, égalité entre les femmes et les hommes, travail décent, production responsable et lutte contre le changement climatique.</p>
        </div>
      </section>
      <section className="s-final">
        <div className="site-wrap">
          <h2>Devenir partenaire</h2>
          <p>Institutions, bailleurs, entreprises, organisations de terrain : construisons ensemble.</p>
          <Link href="/contact" className="s-btn gold">Nous écrire</Link>
        </div>
      </section>
    </SiteLayout>
  );
}
