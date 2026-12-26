export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (value: string): value is Locale => (locales as readonly string[]).includes(value);

/** Clé = dossier dans app/[locale]. Valeurs = segments publics de chaque langue. */
export const routes = {
  biography: { fr: "biographie", en: "biography" },
  music: { fr: "musique-et-video", en: "music-and-video" },
  discography: { fr: "discographie", en: "discography" },
  news: { fr: "actualites", en: "news" },
  events: { fr: "evenements", en: "events" },
  booking: { fr: "booking", en: "booking" },
  gallery: { fr: "galerie", en: "gallery" },
  press: { fr: "presse", en: "press" },
  contact: { fr: "contact", en: "contact" },
  legal: { fr: "mentions-legales", en: "legal-notice" },
  privacy: { fr: "confidentialite", en: "privacy" },
  newsletter: { fr: "newsletter", en: "newsletter" },
} as const;

export type RouteKey = keyof typeof routes;

export function href(locale: Locale, route?: RouteKey, slug?: string) {
  return `/${locale}${route ? `/${routes[route][locale]}` : ""}${slug ? `/${slug}` : ""}`;
}

/** Même page dans une autre langue, à partir de l'URL affichée. */
export function switchLocale(pathname: string, to: Locale) {
  const [, from = "", segment, ...rest] = pathname.split("/");
  if (!isLocale(from)) return `/${to}`;
  const route = (Object.keys(routes) as RouteKey[]).find((key) => routes[key][from] === segment);
  if (!route) return `/${to}`;
  return [href(to, route), ...rest].join("/");
}

export function localizedRewrites() {
  return (Object.keys(routes) as RouteKey[]).flatMap((key) =>
    locales
      .filter((locale) => routes[key][locale] !== key)
      .flatMap((locale) => {
        const source = `/${locale}/${routes[key][locale]}`;
        const destination = `/${locale}/${key}`;
        // Deux règles : avec « :path* » seul, Vercel transforme /fr/discographie.rsc en /fr/discography/.rsc.
        return [{ source, destination }, { source: `${source}/:path+`, destination: `${destination}/:path+` }];
      }),
  );
}
