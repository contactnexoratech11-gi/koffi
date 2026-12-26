import Link from "next/link";
import { ACTIONS, BOOKING_STATUS } from "@/admin/labels";
import { Head, Notice, StatusTag } from "@/components/admin/bits";
import { can, type Module } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { mailConfigured, env } from "@/lib/env";
import { formatDate, today } from "@/lib/format";
import { storageReady } from "@/lib/storage";
import { getSite } from "@/server/content";
import { getTraffic } from "@/server/analytics";

/** Ce qui manque encore, limité aux modules de la personne connectée. */
async function missingItems(user: Awaited<ReturnType<typeof requireUser>>) {
  const [contact, legal, covers, articles, events] = await Promise.all([
    getSite("contact"), getSite("legal"), db.release.count({ where: { status: "PUBLISHED", coverId: null } }), db.article.count({ where: { status: "PUBLISHED" } }), db.event.count({ where: { status: "PUBLISHED", date: { gte: today() } } }),
  ]);
  const items: [Module, boolean, string, string][] = [
    ["site", !contact.email, "Renseigner l’e-mail officiel", "/admin/site/contact"], ["site", !legal.legalFr, "Rédiger les mentions légales", "/admin/site/legal"], ["site", !legal.privacyFr, "Rédiger la politique de confidentialité", "/admin/site/legal"],
    ["music", covers > 0, `Ajouter ${covers} pochette${covers > 1 ? "s" : ""} manquante${covers > 1 ? "s" : ""}`, "/admin/c/releases"], ["news", !articles, "Publier une première actualité", "/admin/c/articles/new"], ["events", !events, "Annoncer un premier concert", "/admin/c/events/new"],
  ];
  return items.filter(([m, missing]) => missing && can(user, m)).map(([, , label, href]) => [label, href] as const);
}

export default async function Dashboard() {
  const user = await requireUser();
  const admin = user.role === "SUPER_ADMIN";
  const bookings = can(user, "bookings");
  const [articles, albums, events, upcoming, total, pending, latest, activity, traffic, failed] = await Promise.all([
    db.article.count(), db.release.count({ where: { type: { not: "SINGLE" } } }), db.event.count(), db.event.count({ where: { date: { gte: today() }, status: "PUBLISHED" } }),
    bookings ? db.bookingRequest.count() : 0, bookings ? db.bookingRequest.count({ where: { status: { in: ["NEW", "REVIEWING"] } } }) : 0,
    bookings ? db.bookingRequest.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { createdAt: "desc" }, take: 5 }) : [],
    // Chacun voit sa propre activité ; seul le super administrateur voit celle de l'équipe.
    db.auditLog.findMany({ where: admin ? {} : { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8 }),
    getTraffic(), admin ? db.emailLog.count({ where: { status: "FAILED", createdAt: { gte: new Date(Date.now() - 7 * 864e5) } } }) : 0,
  ]);
  const figures: [Module, string, number, string, string?][] = [
    ["bookings", "/admin/bookings", total, "Demandes de booking", `${pending} en attente`], ["events", "/admin/c/events", events, "Événements", `${upcoming} à venir`],
    ["news", "/admin/c/articles", articles, "Actualités"], ["music", "/admin/c/releases", albums, "Albums"],
  ];
  const actions = ([
    ["news", "/admin/c/articles/new", "Publier une actualité"], ["events", "/admin/c/events/new", "Annoncer un concert"], ["music", "/admin/c/releases/new", "Ajouter un album"], ["gallery", "/admin/c/gallery/new", "Ajouter une photo ou une vidéo"],
    ["site", "/admin/site/hero", "Changer la photo d’accueil"], ["site", "/admin/texts", "Modifier les textes"], ["newsletter", "/admin/newsletter", "Écrire une newsletter"],
  ] as [Module, string, string][]).filter(([m]) => can(user, m));
  const todo = await missingItems(user);
  return (
    <>
      <Head title="Espace administrateur" />
      {admin && !mailConfigured && <Notice tone="warn">Les e-mails ne partent pas : le serveur SMTP n’est pas configuré. Les demandes restent enregistrées ici.</Notice>}
      {admin && mailConfigured && !env.managementEmail && <Notice tone="warn">Aucun destinataire pour les demandes : renseignez MANAGEMENT_EMAIL.</Notice>}
      {admin && !storageReady && <Notice tone="warn">Le stockage cloud n’est pas configuré : l’envoi de fichiers est désactivé.</Notice>}
      {failed > 0 && <Notice tone="warn">{failed} e-mails en échec ces sept derniers jours. <Link href="/admin/audit" className="text-mint underline">Voir le journal</Link></Notice>}
      <section className="mb-10">
        <h2 className="mb-3">Que voulez-vous faire ?</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{actions.map(([, href, label]) => <li key={href}><Link href={href} className="btn h-full w-full !justify-start !py-4 text-left">{label}</Link></li>)}</ul>
      </section>
      <ul className="mb-10 grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
        {figures.filter(([m]) => can(user, m)).map(([, href, n, label, note]) => (
          <li key={href} className="bg-panel"><Link href={href} className="block h-full p-5 hover:bg-raise"><span className="block text-4xl font-semibold tabular-nums">{n}</span><span className="mt-1 block">{label}</span>{note && <span className="text-ash">{note}</span>}</Link></li>
        ))}
      </ul>
      <div className="grid gap-10 xl:grid-cols-2">
        {bookings && (
          <section>
            <h2 className="mb-3">Dernières demandes</h2>
            {latest.length ? (
              <ul>{latest.map((b) => (
                <li key={b.id} className="border-t border-line"><Link href={`/admin/bookings/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-mint"><span>{b.fullName}<span className="block text-ash">{b.city}, {b.country}, {formatDate(b.eventDate)}</span></span><StatusTag status={b.status} label={BOOKING_STATUS[b.status]} /></Link></li>
              ))}</ul>
            ) : <p className="text-ash">Aucune demande reçue.</p>}
          </section>
        )}
        {todo.length > 0 && (
          <section>
            <h2 className="mb-3">À compléter avant la mise en ligne</h2>
            <ul>{todo.map(([label, href]) => <li key={label} className="border-t border-line"><Link href={href} className="block py-3 hover:text-mint">{label}</Link></li>)}</ul>
          </section>
        )}
        <section>
          <h2 className="mb-3">Activité récente</h2>
          {activity.length ? <ul>{activity.map((a) => <li key={a.id} className="border-t border-line py-3">{ACTIONS[a.action] ?? a.action} : {a.summary}<span className="block text-ash">{a.actor}, {formatDate(a.createdAt, "fr", { dateStyle: "medium", timeStyle: "short" })} UTC</span></li>)}</ul> : <p className="text-ash">Rien à signaler.</p>}
        </section>
        <section>
          <h2 className="mb-3">Fréquentation, 30 jours</h2>
          {traffic.state === "ok" ? <p className="text-xl">{traffic.visitors.toLocaleString("fr-FR")} visiteurs, {traffic.pageviews.toLocaleString("fr-FR")} pages vues</p>
            : <p className="text-ash">{traffic.state === "off" ? "Aucun outil de mesure n’est connecté." : "L’outil de mesure ne répond pas pour le moment."}</p>}
        </section>
      </div>
    </>
  );
}
