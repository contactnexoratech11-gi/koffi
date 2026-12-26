import type { ReactNode } from "react";
import { logout } from "@/admin/auth-actions";
import { Shell, type NavGroup } from "@/components/admin/shell";
import { can, ROLES, type Module } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

const structure: { title: string; links: [Module | null, string, string][] }[] = [
  { title: "", links: [[null, "/admin", "Tableau de bord"]] },
  { title: "Demandes", links: [["bookings", "/admin/bookings", "Bookings"], ["messages", "/admin/messages", "Messages"]] },
  {
    title: "Contenus",
    links: [
      ["news", "/admin/c/articles", "Actualités"], ["events", "/admin/c/events", "Événements"], ["music", "/admin/c/releases", "Albums et singles"], ["gallery", "/admin/c/gallery", "Galerie"],
      ["biography", "/admin/site/biography", "Biographie"], ["biography", "/admin/c/timeline", "Chronologie"], ["partners", "/admin/c/partners", "Partenaires"], ["press", "/admin/c/press", "Espace presse"], ["media", "/admin/media", "Fichiers"],
    ],
  },
  { title: "Diffusion", links: [["newsletter", "/admin/newsletter", "Newsletter"]] },
  { title: "Réglages", links: [["site", "/admin/site/hero", "Page d’accueil"], ["site", "/admin/texts", "Textes du site"], ["site", "/admin/site/contact", "Contact et réseaux"], ["site", "/admin/site/legal", "Textes légaux"], ["users", "/admin/users", "Utilisateurs"], ["audit", "/admin/audit", "Journal"]] },
];

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [bookings, messages] = await Promise.all([
    can(user, "bookings") ? db.bookingRequest.count({ where: { status: "NEW" } }) : 0,
    can(user, "messages") ? db.contactMessage.count({ where: { handled: false } }) : 0,
  ]);
  const badges: Record<string, number> = { "/admin/bookings": bookings, "/admin/messages": messages };
  const groups: NavGroup[] = structure
    .map((g) => ({ title: g.title, links: g.links.filter(([m]) => !m || can(user, m)).map(([, href, label]) => ({ href, label, badge: badges[href] })) }))
    .filter((g) => g.links.length);
  return <Shell groups={groups} logout={logout} user={{ name: user.name, role: ROLES[user.role].label }}>{children}</Shell>;
}
