# Suquali Africa — Site internet et espace de gestion

*Chaque initiative mérite de grandir.*

Une seule application, une seule base de données :

- **Le site public** : accueil, qui sommes-nous, annuaire des entreprises accompagnées, formations (avec inscription en ligne), actualités, demande d'accompagnement, contact.
- **L'espace de gestion** (`/espace`) : le réseau interne et le suivi des bénéficiaires.

Le site et l'espace sont reliés : ce que l'équipe publie dans l'espace apparaît sur le site, et ce que les visiteurs envoient depuis le site arrive dans l'espace.

| Sur le site | Vient de l'espace |
| --- | --- |
| Annuaire « Nos entreprises » | Vitrines des bénéficiaires marquées « en ligne » |
| Actualités | Publications du réseau marquées « sur le site » |
| Formations | Formations ouvertes aux inscriptions en ligne |
| Ressources gratuites | Ressources marquées « aussi sur le site » |
| Chiffres d'impact (dès 10 bénéficiaires) | Fiches des bénéficiaires |
| Coordonnées du pied de page et de Contact | Site et paramètres |

| Depuis le site | Arrive dans l'espace |
| --- | --- |
| « Se faire accompagner » | Demandes : un clic crée la fiche bénéficiaire |
| Inscription à une formation | Liste des participants de la formation |
| Contact | Messages de contact |

## L'espace de gestion

- **Tableau de bord** : bénéficiaires, formalisations, part de femmes et de jeunes, emplois, financements, parcours, entreprises à relancer, prochaines actions.
- **Bénéficiaires** : fiche complète, parcours en 5 étapes (diagnostic, structuration, renforcement, outils, croissance), historique de suivi, vitrine publique, accès personnel de l'entrepreneur, export.
- **Réseau Suquali** : fil d'actualités avec photos et commentaires. Les publications des entrepreneurs sont validées par l'équipe avant d'être visibles.
- **Formations** : programmation, inscriptions (site et espace), présences, rappels WhatsApp.
- **Ressources** : guides, modèles et liens.
- **Comptes** et **Site et paramètres**.

### Gestion interne

- **Équipe et tâches** : tâches avec responsable, échéance, priorité et projet ; réunions et procès-verbaux imprimables.
- **Finances** : recettes et dépenses numérotées (REC-, DEP-), pièce justificative jointe, solde par mode (espèces, Wave, Orange Money, banque), export. Une opération ne se supprime jamais : elle s'annule avec un motif.
- **Partenaires** : institutions, bailleurs, ONG, entreprises ; état de la relation, contacts, fonds reçus.
- **Projets** : budget, fonds reçus et dépensés, tâches et documents liés.
- **Documents** : fichiers (PDF, images, Word, Excel, PowerPoint, 3 Mo au plus) ou liens ; documents confidentiels réservés à la direction et aux finances.

Rôles : administrateur, direction, trésorier (finances, partenaires, projets, documents), conseiller, consultation (lecture seule), entrepreneur accompagné (réseau, son entreprise, sa vitrine, formations, ressources).

## Stack

- Next.js (Pages Router) : pages et API
- PostgreSQL (Neon conseillé) via `pg`
- Déploiement Vercel

Les tables sont créées automatiquement au premier lancement (`lib/schema.js`).

## Lancer en local

```bash
npm install
cp .env.example .env.local   # renseigner DATABASE_URL et JWT_SECRET
npm run dev
```

Ouvrir `/connexion` : la première fois, la page propose de créer le compte administrateur.

## Mise en ligne

1. Créer une base sur Neon et copier la chaîne de connexion.
2. Importer ce dépôt sur Vercel.
3. Ajouter les variables `DATABASE_URL` et `JWT_SECRET` (longue chaîne aléatoire).
4. Déployer, ouvrir `/connexion`, créer le compte administrateur, puis remplir « Site et paramètres ».
