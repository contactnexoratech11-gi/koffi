import { toSearch } from "@/admin/bookings";
import { ACTIONS, EMAIL_STATUS } from "@/admin/labels";
import { Head, Pager, pageOf, StatusTag } from "@/components/admin/bits";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

const SIZE = 50;

export default async function Audit({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermission("audit");
  const search = toSearch(await searchParams);
  const page = pageOf(search);
  const [rows, total, mails] = await Promise.all([db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: SIZE, skip: (page - 1) * SIZE }), db.auditLog.count(), db.emailLog.findMany({ orderBy: { createdAt: "desc" }, take: 15 })]);
  const stamp = (d: Date) => formatDate(d, "fr", { dateStyle: "short", timeStyle: "medium" });
  return (
    <>
      <Head title="Journal" />
      <section className="mb-12"><h2 className="mb-3">Opérations (heure UTC)</h2><div className="overflow-x-auto"><table className="table"><thead><tr><th>Date</th><th>Auteur</th><th>Opération</th><th>Détail</th></tr></thead><tbody>{rows.map((a) => <tr key={a.id}><td className="whitespace-nowrap text-ash">{stamp(a.createdAt)}</td><td>{a.actor}</td><td>{ACTIONS[a.action] ?? a.action}</td><td>{a.summary}</td></tr>)}</tbody></table></div><Pager page={page} pages={Math.ceil(total / SIZE)} params={search} /></section>
      <section><h2 className="mb-3">Derniers e-mails</h2>{mails.length ? <div className="overflow-x-auto"><table className="table"><thead><tr><th>Date</th><th>Destinataire</th><th>Objet</th><th>État</th></tr></thead><tbody>{mails.map((m) => <tr key={m.id}><td className="whitespace-nowrap text-ash">{stamp(m.createdAt)}</td><td>{m.to}</td><td>{m.subject}{m.error && <span className="block text-alert">{m.error}</span>}</td><td><StatusTag status={m.status} label={EMAIL_STATUS[m.status]} /></td></tr>)}</tbody></table></div> : <p className="text-ash">Aucun e-mail.</p>}</section>
    </>
  );
}
