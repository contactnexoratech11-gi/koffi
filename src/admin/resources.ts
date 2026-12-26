import type { Module } from "@/lib/auth/permissions";

export type Option = [value: string, label: string];
export type RowColumn = { name: string; label: string; type?: "text" | "url" | "number" | "select"; options?: Option[]; required?: boolean };
export type Field = {
  name: string;
  label: string;
  type: "text" | "textarea" | "markdown" | "number" | "date" | "datetime" | "time" | "url" | "video" | "select" | "relation" | "checkbox" | "image" | "document" | "rows";
  /** Produit deux champs, nomFr et nomEn. Seul le français peut être obligatoire. */
  bilingual?: boolean;
  required?: boolean;
  help?: string;
  options?: Option[];
  relation?: "articleCategory" | "galleryCategory";
  columns?: RowColumn[];
  min?: number;
  max?: number;
};

export type Resource = {
  module: Module;
  model: "release" | "article" | "articleCategory" | "event" | "galleryItem" | "galleryCategory" | "partner" | "pressItem" | "timelineEntry";
  plural: string;
  singular: string;
  /** Champ affiché comme titre dans les listes. */
  title: string;
  /** Champ source de l'adresse publique. */
  slugFrom?: string;
  statuses?: Option[];
  orderBy: Record<string, "asc" | "desc">[];
  summary: { name: string; label: string; options?: Option[]; format?: "date" }[];
  fields: Field[];
};

const publish: Option[] = [["DRAFT", "Brouillon"], ["PUBLISHED", "Publié"]];
const releaseTypes: Option[] = [["SOLO", "Album solo"], ["GROUP", "Album du Quartier Latin"], ["COLLABORATION", "Album commun"], ["SINGLE", "Single ou maxi-single"], ["COMPILATION", "Compilation"]];
const timelineKinds: Option[] = [["MILESTONE", "Étape"], ["COLLABORATION", "Collaboration"], ["AWARD", "Distinction"]];
const pressKinds: Option[] = [["RELEASE", "Communiqué"], ["KIT", "Dossier de presse"], ["PHOTO", "Photographie officielle"]];
const galleryKinds: Option[] = [["IMAGE", "Photographie"], ["VIDEO", "Vidéo"]];
const videoHelp = "Lien YouTube ou Vimeo.";

export const resources: Record<string, Resource> = {
  releases: {
    module: "music", model: "release", plural: "Albums et singles", singular: "Sortie", title: "title", slugFrom: "title", statuses: publish,
    orderBy: [{ year: "desc" }, { title: "asc" }],
    summary: [{ name: "year", label: "Année" }, { name: "type", label: "Format", options: releaseTypes }],
    fields: [
      { name: "title", label: "Titre", type: "text", required: true },
      { name: "type", label: "Format", type: "select", options: releaseTypes, required: true },
      { name: "year", label: "Année", type: "number", required: true, min: 1950, max: 2100 },
      { name: "credit", label: "Avec", type: "text", help: "Artistes associés, le cas échéant." },
      { name: "label", label: "Label", type: "text" },
      { name: "featured", label: "Présenter sur la page d’accueil", type: "checkbox" },
      { name: "coverId", label: "Pochette", type: "image" },
      { name: "description", label: "Présentation", type: "markdown", bilingual: true },
      { name: "tracks", label: "Titres", type: "rows", columns: [{ name: "title", label: "Titre", required: true }, { name: "duration", label: "Durée" }] },
      { name: "links", label: "Liens d’écoute officiels", type: "rows", columns: [{ name: "label", label: "Plateforme", required: true }, { name: "url", label: "Adresse", type: "url", required: true }] },
    ],
  },
  articles: {
    module: "news", model: "article", plural: "Actualités", singular: "Actualité", title: "titleFr", slugFrom: "titleFr", statuses: publish,
    orderBy: [{ publishedAt: "desc" }], summary: [{ name: "publishedAt", label: "Parution", format: "date" }],
    fields: [
      { name: "title", label: "Titre", type: "text", bilingual: true, required: true },
      { name: "summary", label: "Résumé", type: "textarea", bilingual: true, required: true },
      { name: "body", label: "Texte", type: "markdown", bilingual: true, required: true },
      { name: "categoryId", label: "Catégorie", type: "relation", relation: "articleCategory" },
      { name: "publishedAt", label: "Date de parution (heure UTC)", type: "datetime", required: true, help: "Une date future programme la parution." },
      { name: "imageId", label: "Image", type: "image" },
      { name: "videoUrl", label: "Vidéo", type: "video", help: videoHelp },
    ],
  },
  "news-categories": {
    module: "news", model: "articleCategory", plural: "Catégories d’actualités", singular: "Catégorie", title: "nameFr", slugFrom: "nameFr", orderBy: [{ nameFr: "asc" }], summary: [],
    fields: [{ name: "name", label: "Nom", type: "text", bilingual: true, required: true }],
  },
  events: {
    module: "events", model: "event", plural: "Événements", singular: "Événement", title: "titleFr", slugFrom: "titleFr",
    statuses: [...publish, ["CANCELLED", "Annulé"], ["ARCHIVED", "Archivé"]], orderBy: [{ date: "desc" }],
    summary: [{ name: "date", label: "Date", format: "date" }, { name: "city", label: "Ville" }, { name: "country", label: "Pays" }],
    fields: [
      { name: "title", label: "Titre", type: "text", bilingual: true, required: true },
      { name: "date", label: "Date", type: "date", required: true },
      { name: "time", label: "Heure locale", type: "time" },
      { name: "city", label: "Ville", type: "text", required: true },
      { name: "country", label: "Pays", type: "text", required: true },
      { name: "venue", label: "Salle", type: "text" },
      { name: "organizer", label: "Organisateur", type: "text" },
      { name: "posterId", label: "Affiche officielle", type: "image" },
      { name: "description", label: "Description", type: "markdown", bilingual: true },
      { name: "ticketUrl", label: "Billetterie partenaire", type: "url", help: "Lien général. Chaque catégorie de place peut avoir le sien." },
      {
        name: "tiers", label: "Catégories de places", type: "rows",
        columns: [
          { name: "name", label: "Catégorie", required: true }, { name: "price", label: "Prix", type: "number" }, { name: "currency", label: "Devise" },
          { name: "availability", label: "Disponibilité", type: "select", options: [["AVAILABLE", "Disponible"], ["LIMITED", "Dernières places"], ["SOLD_OUT", "Complet"], ["NOT_ON_SALE", "Pas encore en vente"]] },
          { name: "url", label: "Lien d’achat", type: "url" },
        ],
      },
    ],
  },
  gallery: {
    module: "gallery", model: "galleryItem", plural: "Galerie", singular: "Média", title: "titleFr", statuses: publish, orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    summary: [{ name: "kind", label: "Type", options: galleryKinds }, { name: "position", label: "Ordre" }],
    fields: [
      { name: "title", label: "Titre", type: "text", bilingual: true, required: true },
      { name: "kind", label: "Type", type: "select", options: galleryKinds, required: true },
      { name: "categoryId", label: "Catégorie", type: "relation", relation: "galleryCategory" },
      { name: "imageId", label: "Image", type: "image", help: "Obligatoire pour une photographie. Sert de vignette à une vidéo." },
      { name: "videoUrl", label: "Vidéo", type: "video", help: videoHelp },
      { name: "position", label: "Ordre d’affichage", type: "number", min: 0, max: 9999 },
    ],
  },
  "gallery-categories": {
    module: "gallery", model: "galleryCategory", plural: "Catégories de la galerie", singular: "Catégorie", title: "nameFr", slugFrom: "nameFr", orderBy: [{ position: "asc" }], summary: [{ name: "position", label: "Ordre" }],
    fields: [{ name: "name", label: "Nom", type: "text", bilingual: true, required: true }, { name: "position", label: "Ordre d’affichage", type: "number", min: 0, max: 9999 }],
  },
  timeline: {
    module: "biography", model: "timelineEntry", plural: "Chronologie", singular: "Élément", title: "titleFr", statuses: publish, orderBy: [{ year: "asc" }],
    summary: [{ name: "year", label: "Année" }, { name: "kind", label: "Nature", options: timelineKinds }],
    fields: [
      { name: "title", label: "Titre", type: "text", bilingual: true, required: true },
      { name: "year", label: "Année", type: "number", required: true, min: 1900, max: 2100 },
      { name: "kind", label: "Nature", type: "select", options: timelineKinds, required: true },
      { name: "text", label: "Texte", type: "textarea", bilingual: true },
      { name: "imageId", label: "Image", type: "image" },
    ],
  },
  partners: {
    module: "partners", model: "partner", plural: "Partenaires", singular: "Partenaire", title: "name", statuses: publish, orderBy: [{ position: "asc" }, { name: "asc" }], summary: [{ name: "url", label: "Lien" }],
    fields: [
      { name: "name", label: "Nom", type: "text", required: true },
      { name: "logoId", label: "Logo", type: "image" },
      { name: "description", label: "Description", type: "textarea", bilingual: true },
      { name: "url", label: "Lien externe", type: "url" },
      { name: "position", label: "Ordre d’affichage", type: "number", min: 0, max: 9999 },
    ],
  },
  press: {
    module: "press", model: "pressItem", plural: "Espace presse", singular: "Document", title: "titleFr", statuses: publish, orderBy: [{ publishedAt: "desc" }],
    summary: [{ name: "kind", label: "Nature", options: pressKinds }, { name: "publishedAt", label: "Date", format: "date" }],
    fields: [
      { name: "title", label: "Titre", type: "text", bilingual: true, required: true },
      { name: "kind", label: "Nature", type: "select", options: pressKinds, required: true },
      { name: "text", label: "Texte", type: "markdown", bilingual: true },
      { name: "fileId", label: "Fichier (PDF ou image)", type: "document" },
      { name: "downloadable", label: "J’atteste disposer des droits : autoriser le téléchargement", type: "checkbox" },
      { name: "externalUrl", label: "Lien externe", type: "url", help: "Pour un dossier hébergé ailleurs." },
      { name: "publishedAt", label: "Date (heure UTC)", type: "datetime", required: true },
    ],
  },
};

export const getResource = (key: string): Resource | null => (Object.hasOwn(resources, key) ? resources[key]! : null);

/** Contenus uniques, décrits avec les mêmes champs. */
export const sitePages: Record<"hero" | "biography" | "contact" | "legal", { module: Module; title: string; fields: Field[] }> = {
  hero: {
    module: "site", title: "Page d’accueil",
    fields: [
      { name: "imageId", label: "Grande photographie officielle", type: "image", help: "Remplace le disque animé de l’ouverture. Format horizontal, 2 400 px de large ou plus." },
      { name: "epithet", label: "Titre affiché sous le nom", type: "text", help: "Par exemple : THE GOAT INTEMPOREL. Vide : rien n’est affiché." },
      { name: "tagline", label: "Signature artistique", type: "text", bilingual: true, required: true },
      { name: "intro", label: "Phrase de présentation", type: "textarea", bilingual: true, required: true },
      { name: "statement", label: "Texte d’ouverture", type: "textarea", bilingual: true },
    ],
  },
  biography: {
    module: "biography", title: "Biographie",
    fields: [
      { name: "body", label: "Biographie", type: "markdown", bilingual: true, required: true, help: "Les intertitres séparent les chapitres." },
      { name: "portraitId", label: "Premier portrait", type: "image" },
      { name: "secondImageId", label: "Second portrait", type: "image" },
    ],
  },
  contact: {
    module: "site", title: "Contact et réseaux",
    fields: [
      { name: "email", label: "E-mail officiel", type: "text" }, { name: "phone", label: "Téléphone", type: "text" }, { name: "address", label: "Adresse", type: "textarea" },
      { name: "instagram", label: "Instagram", type: "url" }, { name: "facebook", label: "Facebook", type: "url" }, { name: "youtube", label: "YouTube", type: "url" }, { name: "tiktok", label: "TikTok", type: "url" },
      { name: "x", label: "X", type: "url" }, { name: "spotify", label: "Spotify", type: "url" }, { name: "appleMusic", label: "Apple Music", type: "url" },
    ],
  },
  legal: {
    module: "site", title: "Textes légaux",
    fields: [{ name: "legal", label: "Mentions légales", type: "markdown", bilingual: true }, { name: "privacy", label: "Politique de confidentialité", type: "markdown", bilingual: true }],
  },
};
