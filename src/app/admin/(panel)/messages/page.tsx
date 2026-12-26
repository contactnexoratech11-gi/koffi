import Link from "next/link";
import { toSearch } from "@/admin/bookings";
import { deleteMessage, toggleMessage } from "@/admin/desk-actions";
import { TOPICS } from "@/admin/labels";
import { Head, Pager, pageOf } from "@/components/admin/bits";
import { ConfirmButton } from "@/components/admin/form";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

const SIZE = 20;

export default async function Messages({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermission("messages");
  const search = toSearch(await searchParams);
  const handled = search.get("v") === "done";
  const page = pageOf(search);
  const [rows, total] = await Promise.all([db.contactMessage.findMany({ where: { handled }, orderBy: { createdAt: "desc" }, take: SIZE, skip: (page - 1) * SIZE }), db.contactMessage.count({ where: { handled } })]);
  return (
    <>
      <Head title="Messages"><Link href="/admin/messages" className={`btn ${handled ? "" : "btn-main"}`}>À traiter</Link><Link href="/admin/messages?v=done" className={`btn ${handled ? "btn-main" : ""}`}>Traités</Link></Head>
      {rows.length ? <ul className="max-w-4xl">{rows.map((m) => (
        <li key={m.id} className="border-t border-line py-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3"><h2>{m.name}{m.organization && `, ${m.organization}`}</h2><span className="tag">{TOPICS[m.topic]}</span></div>
          <p className="text-ash"><a href={`mailto:${m.email}`} className="text-mint hover:underline">{m.email}</a>, {formatDate(m.createdAt, "fr", { dateStyle: "medium" })}</p>
          <p className="my-4 whitespace-pre-wrap [overflow-wrap:anywhere]">{m.message}</p>
          <div className="flex gap-3"><form action={toggleMessage.bind(null, m.id, !handled)}><button className="btn">{handled ? "Remettre à traiter" : "Marquer comme traité"}</button></form><ConfirmButton label="Supprimer" question={`Supprimer le message de ${m.name} ?`} action={deleteMessage.bind(null, m.id)} /></div>
        </li>
      ))}</ul> : <p className="text-ash">{handled ? "Aucun message traité." : "Aucun message en attente."}</p>}
      <Pager page={page} pages={Math.ceil(total / SIZE)} params={search} />
    </>
  );
}
