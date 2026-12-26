/**
 * Contenu de départ. Les faits proviennent d'une source publique (Wikipédia, versions
 * française et anglaise, consultées en décembre 2026) et doivent être validés par le management.
 * Aucune actualité, date de concert, photographie ou coordonnée n'est inventée.
 * Relançable : ne remplace jamais un contenu existant.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { slugify } from "../src/lib/format";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 1 }) });

type ReleaseType = "SOLO" | "GROUP" | "COLLABORATION" | "SINGLE" | "COMPILATION";
const releases: [number, string, ReleaseType, string?, string?][] = [
  [1983, "Ngounda", "SOLO", "Tchika"], [1984, "Lady Bo", "SOLO", "Goal Productions"], [1986, "Ngobila", "SOLO", "Afro Rythmes"],
  [1986, "Diva", "SOLO", "Espera"], [1987, "Rue d’amour", "SOLO", "O’Neill"], [1988, "Henriquet", "SOLO", "Kaluila"],
  [1989, "Elle et moi", "SOLO", "Kaluila"], [1990, "Les prisonniers dorment…", "SOLO", "Sonodisc"],
  [1992, "Haut de gamme / Koweït, rive gauche", "SOLO", "Tamaris"], [1993, "Noblesse oblige", "SOLO", "Sonodisc"], [1995, "V12", "SOLO", "Sonodisc"],
  [1997, "Loi", "SOLO", "Sonodisc"], [1999, "Attentat", "SOLO", "Sonodisc"], [2001, "Effrakata", "SOLO", "Sonodisc"], [2004, "Monde arabe", "SOLO", "Sonima"],
  [2008, "Bord ezanga kombo", "SOLO", "Diego Music"], [2012, "Abracadabra", "SOLO", "Rue Stendhal"], [2015, "13ième apôtre", "SOLO", "Koffi Central"],
  [2017, "Nyataquance", "SOLO", "Koffi Central"], [2022, "Légende Éd. Diamond", "SOLO"], [2024, "Platinium, Vol. 2", "SOLO"], [2025, "GOAT Intemporel, Vol. 1", "SOLO"],
  [1992, "Pas de faux pas", "GROUP", "Tamaris, Sonodisc"], [1994, "Magie", "GROUP", "Sonodisc"], [1997, "Ultimatum", "GROUP", "Sonodisc"], [1998, "Droit de véto", "GROUP", "Sonodisc"],
  [2000, "Force de frappe", "GROUP", "Sonodisc"], [2003, "Affaire d’État", "GROUP", "Sonodisc"], [2006, "Danger de mort", "GROUP", "Sonima"],
  [1987, "Aï aï aï, la bombe éclate", "COLLABORATION", "Mayala", "Rigo Star"], [1987, "Dieu voit tout", "COLLABORATION", "", "Fafa de Molokaï"], [1996, "Wake Up", "COLLABORATION", "Sonodisc", "Papa Wemba"],
  [1985, "Iko mbele, iko nyuma", "SINGLE"], [2005, "Boma nga n’elengi", "SINGLE"], [2006, "Swi", "SINGLE"], [2009, "La chicotte à papa", "SINGLE"], [2015, "Bana Zebola", "SINGLE", "Koffi Central"], [2019, "Papa Ngwasuma", "SINGLE"],
  [1990, "Tcha tcho", "COMPILATION"], [1997, "N’djoli 78-79", "COMPILATION"], [1997, "Chante (1985/1986)", "COMPILATION"],
];
const featured = new Set(["Diva", "Haut de gamme / Koweït, rive gauche", "Noblesse oblige", "V12", "Loi", "Wake Up", "Droit de véto", "Attentat", "Force de frappe", "Effrakata", "Affaire d’État", "13ième apôtre"]);

type Kind = "MILESTONE" | "COLLABORATION" | "AWARD";
const timeline: [number, Kind, string, string, string, string][] = [
  [1956, "MILESTONE", "Naissance d’Antoine Christophe Agbepa Mumba", "Antoine Christophe Agbepa Mumba is born", "Le 13 juillet, à Stanleyville, l’actuelle Kisangani", "On 13 July in Stanleyville, now Kisangani"],
  [1977, "COLLABORATION", "« Princesse ya Synza »", "“Princesse ya Synza”", "Enregistré avec Papa Wemba et King Kester Emeneya, le titre le révèle au public", "Recorded with Papa Wemba and King Kester Emeneya, the song introduces him to the public"],
  [1983, "MILESTONE", "Ngounda, premier album", "Ngounda, the first album", "Enregistré à Bruxelles, avec Josky Kiambukuta du TP OK Jazz", "Recorded in Brussels with Josky Kiambukuta of TP OK Jazz"],
  [1986, "MILESTONE", "Création du Quartier Latin", "Quartier Latin is founded", "L’orchestre accompagnera sa carrière et révélera, entre autres, Fally Ipupa et Ferré Gola", "The orchestra goes on to shape his career and introduce Fally Ipupa and Ferré Gola, among others"],
  [1992, "MILESTONE", "Haut de gamme / Koweït, rive gauche", "Haut de gamme / Koweït, rive gauche", "L’album figure dans l’ouvrage « Les 1001 albums qu’il faut avoir écoutés dans sa vie »", "The album is listed in the book “1001 Albums You Must Hear Before You Die”"],
  [1996, "COLLABORATION", "Wake Up, avec Papa Wemba", "Wake Up, with Papa Wemba", "Un album commun entre les deux voix de la rumba congolaise", "A joint album by two voices of Congolese rumba"],
  [1998, "MILESTONE", "L’Olympia puis le Zénith de Paris", "The Olympia, then the Zénith in Paris", "Deux salles parisiennes en quelques semaines, le 29 août et le 7 novembre", "Two Paris venues within weeks, on 29 August and 7 November"],
  [1998, "AWARD", "Kora Award", "Kora Award", "Meilleur artiste d’Afrique centrale", "Best Central African artist"],
  [2000, "MILESTONE", "La scène internationale", "The international stage", "Le 19 février, il se produit dans la plus grande salle de Paris", "On 19 February he performs in the largest arena in Paris"],
  [2002, "AWARD", "Quatre Kora Awards en une soirée", "Four Kora Awards in one night", "Portées par l’album Effrakata, ces récompenses lui valent le surnom de Quadra Kora Man", "Driven by the album Effrakata, the awards earn him the nickname Quadra Kora Man"],
  [2005, "AWARD", "Kora Award de l’artiste de la décennie", "Kora Award for artist of the decade", "Remis lors de la dixième édition, en Afrique du Sud", "Presented at the tenth edition, in South Africa"],
  [2008, "COLLABORATION", "Youssou N’Dour et Lokua Kanza", "Youssou N’Dour and Lokua Kanza", "Ils sont invités sur l’album Bord ezanga kombo, pour « Festival » et « Diabolos »", "They guest on the album Bord ezanga kombo, on “Festival” and “Diabolos”"],
  [2015, "MILESTONE", "13ième apôtre et le phénomène « Selfie »", "13ième apôtre and the “Selfie” phenomenon", "Un quadruple album paru le 13 octobre, son titre « Selfie » circule bien au-delà du continent", "A four-disc album released on 13 October, its song “Selfie” travels far beyond the continent"],
];

const site = {
  hero: {
    taglineFr: "Rumba, tcha tcho, ndombolo", taglineEn: "Rumba, tcha tcho, ndombolo",
    introFr: "Auteur, compositeur, interprète et fondateur du Quartier Latin, une voix de Kinshasa entendue dans le monde entier",
    introEn: "Songwriter, composer, performer and founder of Quartier Latin, a voice from Kinshasa heard around the world",
    statementFr: "Il écrivait pour les autres avant de chanter pour tous, puis il a ralenti la rumba, lui a donné un nom, le tcha tcho, et l’a portée à l’international",
    statementEn: "He wrote for others before he sang for everyone, then he slowed the rumba down, gave it a name, tcha tcho, and took it to the world",
  },
  biography: {
    bodyFr: `Antoine Christophe Agbepa Mumba naît le 13 juillet 1956 à Stanleyville, l’actuelle Kisangani. Il grandit à Kinshasa, au son de Franco Luambo, de Grand Kallé et de Tabu Ley Rochereau. Un voisin lui apprend la guitare.

## L’étudiant qui écrivait des chansons

Parti étudier à Bordeaux, il revient à Kinshasa pendant les vacances et écrit pour les autres. Papa Wemba le remarque et chante ses textes avec Viva La Musica. En 1977, « Princesse ya Synza », enregistrée avec Papa Wemba et King Kester Emeneya, le révèle au public.

Il obtient son diplôme en sciences commerciales en 1980. Trois ans plus tard paraît *Ngounda*, son premier album, enregistré à Bruxelles.

## Le tcha tcho et le Quartier Latin

En 1986, il fonde le Quartier Latin. Il impose aussi une manière : une rumba plus lente, plus intime, qu’il appelle tcha tcho. L’orchestre devient une école. Fally Ipupa et Ferré Gola y passent avant de mener leur propre carrière.

Les années 1990 l’installent au premier plan. *Haut de gamme / Koweït, rive gauche*, en 1992, entre dans la liste des « 1001 albums qu’il faut avoir écoutés dans sa vie ». *Noblesse oblige*, *V12* et *Loi* suivent.

## De l’Olympia à l’international

En 1998, il chante à l’Olympia puis au Zénith de Paris. Le 19 février 2000, il se produit dans la plus grande salle de Paris et s’affirme à l’international. *Effrakata*, en 2001, lui vaut quatre Kora Awards en une seule soirée et un surnom : Quadra Kora Man.

## Transmettre

En 2015 paraît *13ième apôtre*, un quadruple album porté par « Selfie ». Les enregistrements se poursuivent ensuite avec *Nyataquance*, *Légende*, *Platinium* et *GOAT Intemporel*.`,
    bodyEn: `Antoine Christophe Agbepa Mumba was born on 13 July 1956 in Stanleyville, now Kisangani. He grew up in Kinshasa to the sound of Franco Luambo, Grand Kallé and Tabu Ley Rochereau. A neighbour taught him the guitar.

## The student who wrote songs

While studying in Bordeaux, he returned to Kinshasa for the holidays and wrote for other singers. Papa Wemba noticed him and performed his lyrics with Viva La Musica. In 1977, “Princesse ya Synza”, recorded with Papa Wemba and King Kester Emeneya, introduced him to the public.

He graduated in business studies in 1980. Three years later came *Ngounda*, his first album, recorded in Brussels.

## Tcha tcho and Quartier Latin

In 1986 he founded Quartier Latin. He also established a style: a slower, more intimate rumba he called tcha tcho. The orchestra became a school. Fally Ipupa and Ferré Gola passed through it before leading their own careers.

The 1990s brought him to the forefront. *Haut de gamme / Koweït, rive gauche*, from 1992, is listed among the “1001 Albums You Must Hear Before You Die”. *Noblesse oblige*, *V12* and *Loi* followed.

## From the Olympia to the world

In 1998 he sang at the Olympia, then at the Zénith in Paris. On 19 February 2000 he performed in the largest arena in Paris and established himself internationally. *Effrakata*, in 2001, earned him four Kora Awards in a single night and a nickname: Quadra Kora Man.

## Passing it on

In 2015 came *13ième apôtre*, a four-disc album carried by “Selfie”. Recording has continued since with *Nyataquance*, *Légende*, *Platinium* and *GOAT Intemporel*.`,
  },
};

const newsCategories = [["Musique", "Music"], ["Scène", "Live"], ["Presse", "Press"], ["Officiel", "Official"]];
const galleryCategories = [["Photographies", "Photographs"], ["Concerts", "Concerts"], ["Interviews", "Interviews"], ["Clips", "Music videos"], ["Coulisses", "Backstage"], ["Presse", "Press"], ["Événements", "Events"]];

async function main() {
  for (const [key, value] of Object.entries(site)) await db.siteContent.upsert({ where: { key }, create: { key, value }, update: {} });
  await db.articleCategory.createMany({ data: newsCategories.map(([nameFr, nameEn]) => ({ slug: slugify(nameFr!), nameFr: nameFr!, nameEn })), skipDuplicates: true });
  await db.galleryCategory.createMany({ data: galleryCategories.map(([nameFr, nameEn], position) => ({ slug: slugify(nameFr!), nameFr: nameFr!, nameEn, position })), skipDuplicates: true });
  if (!(await db.release.count())) {
    await db.release.createMany({
      data: releases.map(([year, title, type, label = "", credit = ""]) => ({ year, title, type, label, credit, slug: slugify(title), featured: featured.has(title), status: "PUBLISHED" as const })),
    });
  }
  if (!(await db.timelineEntry.count())) {
    await db.timelineEntry.createMany({
      data: timeline.map(([year, kind, titleFr, titleEn, textFr, textEn]) => ({ year, kind, titleFr, titleEn, textFr, textEn, status: "PUBLISHED" as const })),
    });
  }
  console.log("Contenu de départ en place.");
}

main().finally(() => db.$disconnect());
