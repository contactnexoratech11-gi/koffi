import { notFound } from "next/navigation";
import { deleteContent, saveContent } from "@/admin/content-actions";
import { delegate } from "@/admin/query";
import { getResource } from "@/admin/resources";
import { Head, Notice } from "@/components/admin/bits";
import { ContentForm } from "@/components/admin/content-form";
import { ConfirmButton } from "@/components/admin/form";
import { href, type RouteKey } from "@/i18n/routes";
import { can } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";

const publicRoute: Record<string, RouteKey> = { releases: "discography", articles: "news", events: "events" };
type Props = { params: Promise<{ resource: string; id: string }>; searchParams: Promise<{ created?: string }> };

export default async function Edit({ params, searchParams }: Props) {
  const { resource: key, id } = await params;
  const r = getResource(key);
  if (!r) notFound();
  const user = await requirePermission(r.module, "edit");
  const creating = id === "new";
  const row = creating ? null : await delegate(r.model).findFirst({ where: { id }, ...(key === "events" && { include: { tiers: { orderBy: { position: "asc" } } } }) });
  if (!creating && !row) notFound();
  const route = publicRoute[key];
  const title = row ? String(row[r.title]) : "";
  const online = row && route && (row.status === "PUBLISHED" || row.status === "CANCELLED");
  return (
    <>
      <Head title={row ? title : `${r.singular} : ajout`} back={{ href: `/admin/c/${key}`, label: r.plural }}>
        {online && <a href={href("fr", route, String(row.slug))} target="_blank" className="btn">Voir sur le site</a>}
      </Head>
      {(await searchParams).created && <Notice>Contenu créé.</Notice>}
      <ContentForm
        fields={r.fields} row={row} statuses={r.statuses} canPublish={can(user, r.module, "publish")} action={saveContent.bind(null, key, row?.id ?? null)}
        extra={row && can(user, r.module, "delete") && <ConfirmButton label="Supprimer" question={`Supprimer définitivement « ${title} » ?`} action={deleteContent.bind(null, key, row.id)} />}
      />
    </>
  );
}
