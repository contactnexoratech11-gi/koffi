import Link from "next/link";
import { toSearch } from "@/admin/bookings";
import { deleteSubscriber } from "@/admin/desk-actions";
import { SUBSCRIBER_STATUS } from "@/admin/labels";
import { Head, Notice, Pager, pageOf, StatusTag } from "@/components/admin/bits";
import { ConfirmButton } from "@/components/admin/form";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { mailConfigured } from "@/lib/env";
import { formatDate } from "@/lib/format";

const SIZE = 50;
const LETTER = { DRAFT: "Brouillon", SENDING: "Envoi interrompu", SENT: "Envoyée" };

export default async function Newsletter({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermission("newsletter");
  const search = toSearch(await searchParams);
  const q = (search.get("q") ?? "").trim().slice(0, 100);
  const page = pageOf(search);
  const where = q ? { email: { contains: q, mode: "insensitive" as const } } : {};
  const [letters, subscribers, total, active] = await Promise.all([
    db.newsletter.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { _count: { select: { deliveries: { where: { status: "SENT" } } } } } }),
    db.subscriber.findMany({ where, orderBy: { consentAt: "desc" }, take: SIZE, skip: (page - 1) * SIZE }), db.subscriber.count({ where }), db.subscriber.count({ where: { status: "ACTIVE" } }),
  ]);
  return (
    <>
      <Head title="Newsletter"><Link href="/admin/newsletter/new" className="btn btn-main">Écrire</Link></Head>
      {!mailConfigured && <Notice tone="warn">L’envoi d’e-mails n’est pas configuré. Les inscriptions restent « à confirmer » et aucune newsletter ne peut partir.</Notice>}
      <section className="mb-12"><h2 className="mb-3">Envois</h2>
        {letters.length ? <ul>{letters.map((l) => <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3"><Link href={`/admin/newsletter/${l.id}`} className="hover:text-mint hover:underline">{l.subjectFr}</Link><span className="text-ash">{l.sentAt && `${formatDate(l.sentAt)}, `}{l.status !== "DRAFT" && `${l._count.deliveries} reçus `}<StatusTag status={l.status} label={LETTER[l.status]} /></span></li>)}</ul> : <p className="text-ash">Aucune newsletter.</p>}
      </section>
      <section><h2 className="mb-3">Abonnés : {active} actifs</h2>
        <form className="mb-4 flex gap-3"><input type="search" name="q" defaultValue={q} aria-label="Rechercher une adresse" placeholder="Rechercher une adresse" className="input max-w-xs" /><button className="btn">Rechercher</button></form>
        {subscribers.length > 0 ? <div className="overflow-x-auto"><table className="table"><thead><tr><th>Adresse</th><th>Langue</th><th>Consentement</th><th>Statut</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
          {subscribers.map((s) => <tr key={s.id}><td>{s.email}</td><td>{s.locale === "en" ? "Anglais" : "Français"}</td><td className="text-ash" title={s.consentText}>{formatDate(s.consentAt)}</td><td><StatusTag status={s.status} label={SUBSCRIBER_STATUS[s.status]} /></td><td className="text-right"><ConfirmButton className="text-alert hover:underline" label="Effacer" question={`Effacer définitivement ${s.email} ?`} action={deleteSubscriber.bind(null, s.id)} /></td></tr>)}
        </tbody></table></div> : <p className="text-ash">Aucun abonné.</p>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} params={search} />
      </section>
    </>
  );
}
