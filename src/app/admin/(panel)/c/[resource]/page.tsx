import Link from "next/link";
import { notFound } from "next/navigation";
import { toSearch } from "@/admin/bookings";
import { delegate } from "@/admin/query";
import { getResource } from "@/admin/resources";
import { Head, Notice, Pager, pageOf, StatusTag } from "@/components/admin/bits";
import { requirePermission } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";

const SIZE = 30;
const related: Record<string, [string, string]> = { articles: ["news-categories", "Catégories"], gallery: ["gallery-categories", "Catégories"] };
type Props = { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function List({ params, searchParams }: Props) {
  const { resource: key } = await params;
  const r = getResource(key);
  if (!r) notFound();
  await requirePermission(r.module);
  const search = toSearch(await searchParams);
  const q = (search.get("q") ?? "").trim().slice(0, 100);
  const status = r.statuses?.find(([v]) => v === search.get("status"))?.[0];
  const page = pageOf(search);
  const where = { ...(q && { [r.title]: { contains: q, mode: "insensitive" } }), ...(status && { status }) };
  const [rows, total] = await Promise.all([delegate(r.model).findMany({ where, orderBy: r.orderBy, take: SIZE, skip: (page - 1) * SIZE }), delegate(r.model).count({ where })]);
  const cell = (c: (typeof r.summary)[number], v: unknown) => (c.options?.find(([k]) => k === v)?.[1] ?? (v instanceof Date ? formatDate(v, "fr", { dateStyle: "medium" }) : String(v ?? "")));
  const side = related[key];
  return (
    <>
      <Head title={r.plural}>{side && <Link href={`/admin/c/${side[0]}`} className="btn">{side[1]}</Link>}<Link href={`/admin/c/${key}/new`} className="btn btn-main">Ajouter</Link></Head>
      {search.has("deleted") && <Notice>Contenu supprimé.</Notice>}
      <form className="mb-6 flex flex-wrap gap-3">
        <input type="search" name="q" defaultValue={q} aria-label="Rechercher par titre" placeholder="Rechercher par titre" className="input max-w-xs" />
        {r.statuses && <select name="status" defaultValue={status ?? ""} aria-label="Statut" className="input !w-auto"><option value="">Tous les statuts</option>{r.statuses.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
        <button className="btn">Filtrer</button>
      </form>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>{r.singular}</th>{r.summary.map((c) => <th key={c.name}>{c.label}</th>)}{r.statuses && <th>Statut</th>}</tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.id}><td><Link href={`/admin/c/${key}/${row.id}`} className="font-medium hover:text-mint hover:underline">{String(row[r.title])}</Link></td>{r.summary.map((c) => <td key={c.name} className="text-ash">{cell(c, row[c.name])}</td>)}{r.statuses && <td><StatusTag status={row.status!} label={r.statuses.find(([v]) => v === row.status)?.[1] ?? ""} /></td>}</tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="text-ash">{q || status ? "Aucun résultat." : "Rien pour le moment. Ajoutez le premier contenu."}</p>}
      <Pager page={page} pages={Math.ceil(total / SIZE)} params={search} />
    </>
  );
}
