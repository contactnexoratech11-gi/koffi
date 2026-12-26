import Link from "next/link";
import { bookingFilters, toSearch } from "@/admin/bookings";
import { BOOKING_STATUS } from "@/admin/labels";
import { Head, Notice, Pager, pageOf, StatusTag } from "@/components/admin/bits";
import { fr } from "@/i18n/fr";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

const SIZE = 30;

export default async function Bookings({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermission("bookings");
  const search = toSearch(await searchParams);
  const f = bookingFilters(search);
  const page = pageOf(search);
  const [rows, total] = await Promise.all([db.bookingRequest.findMany({ where: f.where, orderBy: { createdAt: "desc" }, take: SIZE, skip: (page - 1) * SIZE }), db.bookingRequest.count({ where: f.where })]);
  return (
    <>
      <Head title="Demandes de booking"><a href={`/admin/export/bookings?${search}`} className="btn">Exporter ({total})</a></Head>
      {search.has("deleted") && <Notice>Demande supprimée.</Notice>}
      <form className="mb-6 flex flex-wrap items-end gap-3">
        <label className="grow sm:max-w-xs"><span className="mb-1 block text-ash">Demandeur, ville ou référence</span><input type="search" name="q" defaultValue={f.q} className="input" /></label>
        <label><span className="mb-1 block text-ash">Statut</span><select name="status" defaultValue={f.status ?? ""} className="input"><option value="">Tous sauf archivés</option>{Object.entries(BOOKING_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label><span className="mb-1 block text-ash">Filtrer sur</span><select name="by" defaultValue={f.by} className="input"><option value="created">Date de réception</option><option value="event">Date souhaitée</option></select></label>
        <label><span className="mb-1 block text-ash">Du</span><input type="date" name="from" defaultValue={f.from} className="input" /></label>
        <label><span className="mb-1 block text-ash">Au</span><input type="date" name="to" defaultValue={f.to} className="input" /></label>
        <button className="btn">Filtrer</button>
        {search.size > 0 && <Link href="/admin/bookings" className="py-2.5 text-mint hover:underline">Réinitialiser</Link>}
      </form>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Demandeur</th><th>Prestation</th><th>Date souhaitée</th><th>Lieu</th><th>Budget</th><th>Reçue le</th><th>Statut</th></tr></thead>
            <tbody>{rows.map((b) => (
              <tr key={b.id}>
                <td><Link href={`/admin/bookings/${b.id}`} className="font-medium hover:text-mint hover:underline">{b.fullName}</Link><span className="block text-ash">{b.reference}</span></td>
                <td>{fr.booking.services[b.serviceType as keyof typeof fr.booking.services] ?? b.serviceType}</td><td className="whitespace-nowrap">{formatDate(b.eventDate, "fr", { dateStyle: "medium" })}</td>
                <td>{b.city}, {b.country}</td><td>{b.budget}</td><td className="whitespace-nowrap text-ash">{formatDate(b.createdAt, "fr", { dateStyle: "medium" })}</td><td><StatusTag status={b.status} label={BOOKING_STATUS[b.status]} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="text-ash">Aucune demande ne correspond.</p>}
      <Pager page={page} pages={Math.ceil(total / SIZE)} params={search} />
    </>
  );
}
