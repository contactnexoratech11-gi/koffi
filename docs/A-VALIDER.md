# À fournir ou valider avant la mise en ligne

## Par le management

- [ ] Photographies officielles autorisées : accueil (horizontale), deux portraits, galerie.
- [ ] Pochettes des albums. Tant qu'elles manquent, le site affiche des visuels marqués « Visuel provisoire ».
- [ ] Relecture de la biographie, de la chronologie et de la discographie.
- [ ] Titres des albums et liens d'écoute officiels.
- [ ] Coordonnées et réseaux sociaux officiels.
- [ ] Mentions légales et politique de confidentialité, validées par un juriste.
- [ ] Partenaires officiels et accord pour l'usage de leurs logos.

## Photographies en place

`npm run db:photos` installe 11 photographies de Romario COFFI (Vodoun Days, Ouidah, 2024), publiées sur Wikimedia Commons sous licence CC BY-SA 4.0. Le crédit n’apparaît plus à côté des photos ; il est regroupé en bas des mentions légales. La licence l’exige : tant que ces photos sont utilisées, le conserver à cet endroit. Il disparaît seul quand elles sont supprimées des fichiers. Cette licence couvre le droit d'auteur du photographe, pas le droit à l'image : l'accord de l'artiste reste à confirmer par le management.

## Pochettes, titres et comptes

`npm run db:music` a posé 38 pochettes, avec les titres et les liens Apple Music et Deezer. Les pochettes appartiennent aux labels et producteurs : le management doit confirmer l'autorisation de les afficher avant la mise en ligne. Les listes de titres sont celles des éditions en ligne, qui peuvent différer des disques d'origine.

Sans pochette trouvée : *Lady Bo* (1984), *Rue d'amour* (1987), *Dieu voit tout* (1987).

Les comptes YouTube, Spotify, Instagram, Facebook, TikTok et X viennent de la page de sa chaîne YouTube ; Apple Music, de Wikidata. À confirmer par le management.

## Origine du contenu de départ

La biographie, les dates et les 41 sorties viennent de Wikipédia (versions française et anglaise, décembre 2026). Les textes ont été rédigés pour ce site. Points où les sources divergent ou manquent :

- lieu de naissance : Stanleyville (Kisangani) dans l'introduction, Kinshasa dans le corps de l'article français. Le site retient Stanleyville ;
- premier Kora Award : 1998, meilleur artiste d'Afrique centrale ;
- *Abracadabra* : annoncé pour décembre 2011, paru en janvier 2012 ;
- *Bana Zebola* et *Boma nga n'elengi* : format et année à confirmer ;
- *La vie en rose* (2027), annoncé par la version française, n'a pas été repris.

La biographie ne mentionne pas les procédures judiciaires rapportées par la presse. Ce choix éditorial revient au management.

## Par l'équipe technique

- [ ] Domaine, base hébergée, bucket S3, SMTP avec SPF, DKIM et DMARC.
- [ ] Sauvegardes automatiques et essai de restauration.
- [ ] `npm run db:demo:remove` si des exemples ont été chargés.
