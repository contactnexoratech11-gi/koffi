/** Contenus uniques du site (hors listes). Chaque clé est une ligne de SiteContent. */
export const siteDefaults = {
  hero: { epithet: "THE GOAT INTEMPOREL", taglineFr: "", taglineEn: "", introFr: "", introEn: "", statementFr: "", statementEn: "", imageId: "" },
  biography: { bodyFr: "", bodyEn: "", portraitId: "", secondImageId: "" },
  contact: { email: "", phone: "", address: "", facebook: "", instagram: "", youtube: "", tiktok: "", x: "", spotify: "", appleMusic: "" },
  legal: { legalFr: "", legalEn: "", privacyFr: "", privacyEn: "" },
};

export type SiteKey = keyof typeof siteDefaults;
export type SiteContentOf<K extends SiteKey> = (typeof siteDefaults)[K];
export const isSiteKey = (key: string): key is SiteKey => key in siteDefaults;

export const SOCIALS = [
  ["instagram", "Instagram"], ["facebook", "Facebook"], ["youtube", "YouTube"], ["tiktok", "TikTok"], ["x", "X"], ["spotify", "Spotify"], ["appleMusic", "Apple Music"],
] as const;
