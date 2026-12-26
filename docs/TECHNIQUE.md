# Documentation technique

## Organisation

```
prisma/            schéma, migrations, contenu de départ, exemples
scripts/           base locale, compte administrateur, sauvegarde, restauration
src/proxy.ts       langue, politique de sécurité (CSP), premier filtre de /admin
src/app/[locale]/  site public (fr, en)
src/app/admin/     back-office ; (auth) sans session, (panel) avec session
src/admin/         modules, validation et actions du back-office
src/server/        lectures publiques et formulaires publics
src/components/    motion (3D), site, forms, admin
src/i18n/          textes de l'interface et adresses traduites
src/lib/           base, sessions, droits, e-mails, stockage, SEO
tests/             tests unitaires et de bout en bout
```

## Choix structurants

**Modules déclaratifs.** `src/admin/resources.ts` décrit chaque contenu : champs, statuts, colonnes. La liste, le formulaire, la validation et les droits en découlent. Ajouter un champ demande une colonne Prisma, une migration et une ligne dans ce fichier.

**Migrations.** La base locale (PGlite) n'accepte pas `prisma migrate dev`, qui a besoin d'une base temporaire. Générer le SQL ainsi, puis l'appliquer avec `npm run db:deploy` :

```bash
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script > prisma/migrations/AAAAMMJJHHMMSS_nom/migration.sql
```

**Cache.** Les pages publiques sont en cache dix minutes. Un enregistrement au back-office les régénère aussitôt. Les pages à recherche côté serveur (actualités, événements) sont calculées à la demande.

**Langues.** Le français est la langue de référence. Un champ anglais vide affiche le français. Les adresses sont traduites dans `src/i18n/routes.ts`.

**Dates.** Un événement garde la date et l'heure du lieu, sans conversion de fuseau.

**3D.** `vinyl.tsx` dessine le disque en WebGL ; il s'arrête hors de l'écran. `tilt.tsx` et `magnetic.tsx` ne réagissent qu'à la souris. Tout respecte le réglage « réduire les animations ». La photographie officielle, une fois envoyée, remplace le disque.

**Billetterie.** Le site présente les places et renvoie vers le partenaire. Aucun paiement n'est traité ni simulé. `TicketTier` est une table à part entière : une commande pourra s'y rattacher.

## Sécurité

| Sujet | Mise en œuvre |
| --- | --- |
| Mots de passe | scrypt (N = 65 536), 12 caractères minimum, temporaire à changer à la première connexion |
| Sessions | Jeton aléatoire, seule l'empreinte SHA-256 est en base, cookie `__Host-`, `HttpOnly`, `Secure`, `SameSite=Lax`, 12 heures |
| Droits | `requirePermission()` en tête de chaque page, action et route |
| Force brute | 5 essais par compte et par adresse IP, 30 par adresse IP, sur 15 minutes |
| CSRF | Origine vérifiée par Next.js (Server Actions) et par la route d'envoi de fichiers |
| Injection SQL | Prisma, requêtes paramétrées |
| XSS | React, Markdown sans HTML, liens http(s) seulement, CSP avec nonce sur `/admin` |
| Fichiers | Images réencodées en WebP, métadonnées retirées, type vérifié sur le contenu |
| Spam | Champ piège, délai minimal, 5 envois par heure et par adresse IP |
| Vie privée | Adresses IP stockées sous forme d'empreinte, lecteurs vidéo chargés au clic, double consentement à la newsletter |
| Traçabilité | Table `AuditLog`, visible dans « Journal » |

La CSP des pages publiques autorise les scripts en ligne : elles sont en cache et ne peuvent pas porter un nonce par requête.

La limitation par adresse IP lit `x-real-ip` puis `x-forwarded-for`. Hors de Vercel, le proxy en amont doit écraser ces en-têtes.

## Tests de bout en bout

Ils pilotent Chrome et écrivent dans la base : à lancer sur une base de développement uniquement.

```bash
npm run test:smtp            # terminal 1 : messagerie factice
npm run build                # terminal 2, avec SMTP_HOST=127.0.0.1 SMTP_PORT=2525 MANAGEMENT_EMAIL=management@test.local
npm start
npm run test:e2e:public      # terminal 3
ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run test:e2e:admin   # mot de passe temporaire issu de admin:create
```
