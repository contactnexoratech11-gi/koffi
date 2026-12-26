import type { Role } from "@/generated/prisma/enums";

export const MODULES = {
  biography: "Biographie",
  music: "Musique",
  news: "Actualités",
  events: "Événements",
  gallery: "Galerie",
  partners: "Partenaires",
  press: "Presse",
  media: "Fichiers",
  bookings: "Bookings",
  messages: "Messages",
  newsletter: "Newsletter",
  site: "Réglages du site",
  users: "Utilisateurs",
  audit: "Journal",
} as const;

export type Module = keyof typeof MODULES;
export type Action = "view" | "edit" | "publish" | "delete";
export type Actor = { role: Role; modules: string[] };

export const ROLES: Record<Role, { label: string; help: string }> = {
  SUPER_ADMIN: { label: "Super administrateur", help: "Accès total, comptes et journal compris." },
  MANAGEMENT: { label: "Responsable management", help: "Événements, bookings, partenaires et messages." },
  COMMUNICATION: { label: "Responsable communication", help: "Actualités, médias, musique, biographie, presse et newsletter." },
  EDITOR: { label: "Éditeur", help: "Crée et modifie les contenus des modules choisis, sans publier ni supprimer." },
};

/** Modules qu'un super administrateur peut ouvrir à un éditeur. */
export const EDITOR_MODULES: Module[] = ["biography", "music", "news", "events", "gallery", "partners", "press"];

const FULL: Record<Exclude<Role, "SUPER_ADMIN" | "EDITOR">, Module[]> = {
  MANAGEMENT: ["events", "bookings", "partners", "messages", "media"],
  COMMUNICATION: ["news", "gallery", "media", "music", "biography", "press", "newsletter"],
};

export function can(actor: Actor, module: Module, action: Action = "view"): boolean {
  if (actor.role === "SUPER_ADMIN") return true;
  if (actor.role === "EDITOR") {
    if (action !== "view" && action !== "edit") return false;
    if (module === "media") return actor.modules.length > 0;
    return EDITOR_MODULES.includes(module) && actor.modules.includes(module);
  }
  return FULL[actor.role].includes(module);
}
