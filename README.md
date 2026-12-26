# Koffi Olomidé, plateforme officielle

Site public bilingue et back-office. Next.js 16, React 19, TypeScript, Tailwind CSS 4, Motion, Three.js, PostgreSQL, Prisma 7.
Réalisation : AMSUS TECH.

## Démarrer en local

Prérequis : Node.js 22.12 ou plus récent. PostgreSQL n'a pas besoin d'être installé.

```bash
npm install
cp .env.example .env        # puis renseigner APP_SECRET (commande indiquée dans le fichier)
npm run db:local            # base de développement : laisser ce terminal ouvert
```

Dans un second terminal :

```bash
npm run db:deploy           # crée les tables
npm run db:seed             # biographie, discographie, chronologie, catégories
npm run admin:create -- vous@domaine.com "Votre nom"
npm run dev
```

Site : http://localhost:3000. Back-office : http://localhost:3000/admin.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` / `build` / `start` | Développement, compilation, production |
| `npm run typecheck` | Vérification TypeScript |
| `npm test` | Tests unitaires |
| `npm run db:deploy` | Applique les migrations |
| `npm run db:seed` | Contenu de départ, sans jamais écraser l'existant |
| `npm run db:music` | Installe pochettes, titres, liens d’écoute et comptes officiels |
| `npm run db:photos` | Installe les photographies sous licence libre |
| `npm run db:demo` / `db:demo:remove` | Ajoute ou retire des contenus marqués « [Exemple] » |
| `npm run db:backup` / `db:restore -- fichier` | Sauvegarde et restauration |
| `npm run admin:create -- email "Nom"` | Crée un super administrateur ou réinitialise son accès |

`db:demo` écrit directement en base : le site l'affiche après dix minutes au plus, ou dès le prochain enregistrement dans le back-office.

Documentation : [technique](docs/TECHNIQUE.md), [déploiement](docs/DEPLOIEMENT.md), [guide d'administration](docs/GUIDE-ADMINISTRATION.md), [avant la mise en ligne](docs/A-VALIDER.md).
