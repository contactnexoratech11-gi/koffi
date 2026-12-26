# Déploiement

## Vercel

1. Créer une base PostgreSQL hébergée (Neon, Supabase, RDS…) et un bucket compatible S3 (Cloudflare R2, AWS S3…). Le bucket reste privé : le site sert lui-même les fichiers.
2. Importer le dépôt dans Vercel et saisir les variables de `.env.example` :
   - `DATABASE_URL` avec pooler, `DIRECT_URL` sans pooler, `DATABASE_POOL_MAX` à `5` ;
   - `SITE_URL` avec le domaine définitif en `https://` ;
   - `APP_SECRET`, une nouvelle clé propre à la production ;
   - les variables `SMTP_*`, `MAIL_FROM` et `MANAGEMENT_EMAIL` ;
   - les variables `S3_*`, obligatoires sur Vercel.
3. Déployer. `vercel.json` applique les migrations avant la compilation, qui lit la base.
4. Depuis un poste dont le `.env` vise la base de production : `npm run db:seed`, puis `npm run admin:create -- email "Nom"`.
5. Ajouter le nom de domaine. Le certificat HTTPS est automatique.

Fichiers : Vercel refuse les envois de plus de 4,5 Mo. Les images sont réduites dans le navigateur et passent sous cette limite. Pour un PDF plus lourd, utiliser le champ « Lien externe ».

## Serveur classique

```bash
npm ci && npm run db:deploy && npm run build && npm start
```

Placer un proxy HTTPS devant le port 3000. Il doit écraser `X-Real-IP` et transmettre `Host`. Sans `S3_BUCKET`, les fichiers vont dans `./storage`, à sauvegarder avec la base.

## E-mails

Configurer SPF, DKIM et DMARC sur le domaine d'envoi, sinon les messages finissent en indésirables. Le back-office affiche les échecs dans « Journal ».

## Sauvegardes

Activer les sauvegardes automatiques de l'hébergeur de la base et le versionnage du bucket. En complément, `npm run db:backup` crée un export complet dans `./backups`. Il contient des données personnelles : le conserver chiffré. Restaurer dans une base vide et migrée avec `npm run db:restore -- backups/fichier.json.gz`.

## Surveillance

`GET /api/health` répond 200 si l'application joint la base, 503 sinon.
