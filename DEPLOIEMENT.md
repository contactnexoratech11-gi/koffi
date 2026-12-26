# État de la préparation pour Vercel

État au 24 décembre 2026. Ce fichier ne contient aucun mot de passe ni aucune clé.
Le mode d'emploi général (serveur classique, e-mails, sauvegardes) est dans `docs/DEPLOIEMENT.md`.

## En bref

**Le site n'est pas encore publié.** `https://koffi-olomide.vercel.app` répond `404 DEPLOYMENT_NOT_FOUND`, car aucun déploiement n'a été lancé.
Un seul point bloque : l'acceptation des conditions de Neon, nécessaire pour créer la base de données.

## Projet Vercel

| Élément | Valeur |
| --- | --- |
| Espace | AMSUS (`amsus`), formule Hobby |
| Projet | `koffi-olomide` |
| Adresse prévue | `https://koffi-olomide.vercel.app`, à confirmer au premier déploiement |
| Région d'exécution | Francfort (`fra1`), dans `vercel.json` |
| Commande de build | `prisma migrate deploy && npm run build`, dans `vercel.json` |
| Déploiements | aucun |

## Base de données

| | Aujourd'hui, en local | Prévu, en ligne |
| --- | --- | --- |
| Moteur | PostgreSQL embarqué (PGlite), port 5544 | PostgreSQL hébergé par Neon |
| Emplacement | dossier `.base-locale` | Francfort (`fra1`), formule gratuite `free_v3`, nom `koffi-base` |
| État | contenus complets ; à démarrer avec `npm run db:local` | **pas encore créée** |

Accès par Prisma 7. Les migrations sont dans `prisma/migrations` et s'appliquent pendant le build.
La base locale n'est pas accessible depuis Vercel : ses contenus devront être copiés.

## Stockage des fichiers

- Service : Vercel Blob, stockage `koffi-medias`, accès **privé**, Francfort. Le site sert lui-même les images par `/media/…`.
- Contenu : 49 fichiers envoyés (16 Mo), tailles identiques aux fichiers locaux ; un fichier relu en ligne était identique à l'original.
- En local, les fichiers restent dans le dossier `storage`.
- Choix automatique dans `src/lib/storage.ts` : S3 si `S3_BUCKET` est renseigné, sinon Vercel Blob s'il est relié, sinon le disque.
- Vercel limite un envoi à 4,5 Mo. Pour un PDF plus lourd, utiliser le champ « Lien externe ».

## Résultat du build

Lancé sur ce poste le 24 décembre 2026, avec le code actuel et la base locale :

- `npm run build` : réussi, code de sortie 0, 34 pages générées (Next.js 16.5.3, Node 24.21) ;
- `tsc --noEmit` : aucune erreur ;
- tests unitaires : 17 sur 17.

Les tests dans le navigateur (28 publics et 28 du back-office) ont réussi **avant** l'ajout de Vercel Blob et les derniers changements de titres du back-office. Ils n'ont pas été relancés depuis.
Le build n'a **jamais été exécuté sur Vercel**.

## Variables d'environnement (production)

| Nom | Rôle | État |
| --- | --- | --- |
| `SITE_URL` | adresse publique | enregistrée |
| `APP_SECRET` | clé secrète propre à la production | enregistrée |
| `DATABASE_POOL_MAX` | connexions par instance | enregistrée |
| `BLOB_READ_WRITE_TOKEN` | accès au stockage | posée par Vercel |
| `DATABASE_URL` | base, connexion groupée | **manque**, attendue de Neon |
| `DATABASE_URL_UNPOOLED` | base, connexion directe pour les migrations | **manque**, attendue de Neon |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | envoi des e-mails | **à fournir** |
| `MANAGEMENT_EMAIL` | destinataire des demandes | **à fournir** |
| `PLAUSIBLE_DOMAIN`, `PLAUSIBLE_API_KEY` | mesure d'audience | facultatives |

`DIRECT_URL` peut remplacer `DATABASE_URL_UNPOOLED`. Les variables `S3_*` sont inutiles avec Vercel Blob.

## Fait

- [x] Projet Vercel créé et relié à ce dossier
- [x] Prise en charge de Vercel Blob dans le code
- [x] Stockage créé, 49 fichiers envoyés
- [x] Quatre variables de production enregistrées
- [x] Exclusion de l'envoi : `.env`, base locale, sauvegardes et dossier `storage`
- [x] Build réussi en local

## Reste à faire

1. [ ] **Propriétaire du compte** : lire et accepter les conditions de Neon, sur <https://vercel.com/amsus/~/integrations/accept-terms/neon?source=cli>
2. [ ] Créer la base :
   `npx vercel@latest integration add neon --name koffi-base --billing-plan free_v3 --meta region=fra1 --meta auth=false -e production --no-env-pull`
3. [ ] Vérifier que les deux variables `DATABASE_URL…` sont apparues
4. [ ] Appliquer les migrations, puis copier les contenus : `npm run db:backup` sur la base locale, `npm run db:restore` sur la base en ligne
5. [ ] Dans la base en ligne, supprimer les sessions et le compte administrateur temporaire jamais utilisé
6. [ ] Publier : `npx vercel@latest deploy --prod`
7. [ ] Contrôler l'adresse obtenue et corriger `SITE_URL` si elle diffère, puis republier
8. [ ] Vérifier en ligne : pages, images, connexion au back-office, envoi d'une image, demande de booking
9. [ ] Relancer les tests navigateur sur une copie de la base, jamais sur la base en ligne

## Avant l'ouverture au public

- [ ] Accord du management pour les photos de l'artiste, et des labels pour les pochettes
- [ ] Mentions légales et politique de confidentialité : encore vides, alors que le site recueille des données personnelles
- [ ] Messagerie : sans elle, aucun e-mail ne part ; les demandes restent visibles dans le back-office
- [ ] Formule Vercel : Hobby est réservée à un usage personnel et non commercial ; prévoir Pro pour le site officiel
- [ ] Nom de domaine définitif
- [ ] Relecture des contenus : voir `docs/A-VALIDER.md`
