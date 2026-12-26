import "server-only";
import type { ReactNode } from "react";
import type { AdminState } from "@/admin/content-actions";
import type { Row } from "@/admin/query";
import type { Field, Option } from "@/admin/resources";
import { db } from "@/lib/db";
import { MarkdownField, RowsField } from "./editors";
import { ActionForm, Input, SelectField, TextArea } from "./form";
import { MediaPicker } from "./media-picker";

type Props = {
  fields: Field[];
  row: Partial<Row> | null;
  action: (state: AdminState, form: FormData) => Promise<AdminState>;
  statuses?: Option[];
  canPublish: boolean;
  extra?: ReactNode;
};

const text = (v: unknown) => (v === null || v === undefined ? "" : v instanceof Date ? v.toISOString() : String(v));

export async function ContentForm({ fields, row, action, statuses, canPublish, extra }: Props) {
  const needsMedia = fields.some((f) => f.type === "image" || f.type === "document");
  const [library, articleCategory, galleryCategory] = await Promise.all([
    needsMedia ? db.media.findMany({ orderBy: { createdAt: "desc" }, take: 300, select: { id: true, key: true, kind: true, originalName: true } }) : [],
    fields.some((f) => f.relation === "articleCategory") ? db.articleCategory.findMany({ orderBy: { nameFr: "asc" } }) : [],
    fields.some((f) => f.relation === "galleryCategory") ? db.galleryCategory.findMany({ orderBy: { position: "asc" } }) : [],
  ]);
  const media = library.map(({ originalName, ...m }) => ({ ...m, name: originalName }));
  const categories = { articleCategory, galleryCategory };

  const single = (f: Field, name: string, label: string, required?: boolean) => {
    const value = text(row?.[name]);
    const shell = { name, label, help: f.help, required };
    switch (f.type) {
      case "textarea": return <TextArea {...shell} defaultValue={value} />;
      case "markdown": return <MarkdownField {...shell} defaultValue={value} />;
      case "select": return <SelectField {...shell} defaultValue={value || f.options![0]![0]} options={f.options!} />;
      case "relation": return <SelectField {...shell} defaultValue={value} options={[["", "Aucune"], ...categories[f.relation!].map((c): Option => [c.id, c.nameFr])]} />;
      case "checkbox": return <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name={name} defaultChecked={row?.[name] === true} className="size-5 accent-leaf" />{label}</label>;
      case "image": case "document": return <MediaPicker name={name} label={label} help={f.help} type={f.type} library={media} value={value} />;
      case "rows": {
        const rows = ((row?.[name] as Record<string, unknown>[] | undefined) ?? []).map((r) => Object.fromEntries(["id", ...f.columns!.map((c) => c.name)].filter((k) => k in r).map((k) => [k, text(r[k])])));
        return <RowsField name={name} label={label} columns={f.columns!} value={rows} />;
      }
      case "date": return <Input {...shell} type="date" defaultValue={value.slice(0, 10)} />;
      case "datetime": return <Input {...shell} type="datetime-local" defaultValue={(value || new Date().toISOString()).slice(0, 16)} />;
      case "number": return <Input {...shell} type="number" defaultValue={value} min={f.min} max={f.max} />;
      case "time": return <Input {...shell} type="time" defaultValue={value} />;
      default: return <Input {...shell} type={f.type === "text" ? "text" : "url"} defaultValue={value} />;
    }
  };

  return (
    <ActionForm action={action} submit={row ? "Enregistrer" : "Créer"} extra={extra} className="max-w-4xl space-y-7">
      {fields.map((f) =>
        f.bilingual ? (
          <div key={f.name} className={f.type === "text" ? "grid gap-5 md:grid-cols-2" : "space-y-5"}>
            {single({ ...f }, `${f.name}Fr`, `${f.label} (français)`, f.required)}
            {f.type === "text" || !text(row?.[`${f.name}Fr`]) ? single({ ...f, help: undefined }, `${f.name}En`, `${f.label} (anglais)`) : (
              <details open={Boolean(row?.[`${f.name}En`])}><summary className="mb-3 text-mint">Version anglaise</summary>{single({ ...f, help: undefined }, `${f.name}En`, `${f.label} (anglais)`)}</details>
            )}
          </div>
        ) : <div key={f.name}>{single(f, f.name, f.label, f.required)}</div>,
      )}
      {statuses && (canPublish ? (
        <SelectField name="status" label="Statut" defaultValue={text(row?.status) || "DRAFT"} options={statuses} className="!w-auto" />
      ) : <p className="text-ash">Un responsable se charge de la publication. Statut actuel : {statuses.find(([v]) => v === (row?.status ?? "DRAFT"))?.[1]}.</p>)}
    </ActionForm>
  );
}
