import { toSearch } from "@/admin/bookings";
import { deleteMedia, updateMedia } from "@/admin/desk-actions";
import { Head, Pager, pageOf } from "@/components/admin/bits";
import { ActionForm, ConfirmButton, Input } from "@/components/admin/form";
import { Thumb } from "@/components/admin/media-picker";
import { Uploader } from "@/components/admin/uploader";
import { can } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";

const SIZE = 24;

export default async function MediaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requirePermission("media");
  const search = toSearch(await searchParams);
  const page = pageOf(search);
  const [rows, total] = await Promise.all([db.media.findMany({ orderBy: { createdAt: "desc" }, take: SIZE, skip: (page - 1) * SIZE }), db.media.count()]);
  return (
    <>
      <Head title="Fichiers" />
      <p className="mb-6 max-w-2xl text-ash">N’envoyez que des visuels dont vous détenez les droits. La description sert aux personnes malvoyantes et aux moteurs de recherche.</p>
      <Uploader />
      <ul className="grid gap-5 xl:grid-cols-2">
        {rows.map((m) => (
          <li key={m.id} className="panel grid gap-5 sm:grid-cols-[9rem_1fr]">
            <div><Thumb wide media={{ id: m.id, key: m.key, kind: m.kind, name: m.originalName }} /><p className="mt-2 truncate" title={m.originalName}>{m.originalName}</p><p className="text-ash">{m.width ? `${m.width} × ${m.height}, ` : ""}{Math.ceil(m.size / 1024)} Ko</p></div>
            <ActionForm action={updateMedia.bind(null, m.id)} submit="Enregistrer" className="space-y-3" extra={can(user, "media", "delete") && <ConfirmButton label="Supprimer" question={`Supprimer définitivement « ${m.originalName} » ?`} action={deleteMedia.bind(null, m.id)} />}>
              <Input name="altFr" label="Description" defaultValue={m.altFr} /><Input name="altEn" label="Description (anglais)" defaultValue={m.altEn} /><Input name="credit" label="Crédit photo" defaultValue={m.credit} /><Input name="sourceUrl" type="url" label="Lien vers la source ou la licence" defaultValue={m.sourceUrl} />
            </ActionForm>
          </li>
        ))}
      </ul>
      {!rows.length && <p className="text-ash">Aucun fichier.</p>}
      <Pager page={page} pages={Math.ceil(total / SIZE)} params={search} />
    </>
  );
}
