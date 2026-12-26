import { z } from "zod";
import { parseVideo } from "@/lib/format";
import type { Field, RowColumn } from "./resources";

const REQUIRED = "Ce champ est obligatoire.";
const URL_ERROR = "Indiquez une adresse complète, commençant par https://";

/** http(s) uniquement : écarte javascript: et data:. */
const url = z.string().trim().max(1000, "Adresse trop longue.").refine((v) => {
  if (!v) return true;
  try { return ["https:", "http:"].includes(new URL(v).protocol); } catch { return false; }
}, URL_ERROR);

function columnSchema(c: RowColumn): z.ZodType {
  if (c.type === "select") return z.enum(c.options!.map(([v]) => v) as [string, ...string[]]);
  if (c.type === "url") return c.required ? url.refine(Boolean, REQUIRED) : url;
  if (c.type === "number") return z.string().trim().regex(/^\d{0,9}([.,]\d{1,2})?$/, "Indiquez un nombre.");
  const text = z.string().trim().max(300, "Texte trop long.");
  return c.required ? text.min(1, REQUIRED) : text;
}

function fieldSchema(f: Field, required: boolean): z.ZodType {
  switch (f.type) {
    case "checkbox": return z.string().optional().transform((v) => v === "on");
    case "select": return z.enum(f.options!.map(([v]) => v) as [string, ...string[]], "Choisissez une option.");
    case "image": case "document": case "relation": return z.string().max(40).transform((v) => v || null);
    case "number": {
      const range = `Indiquez un nombre entier entre ${f.min} et ${f.max}.`;
      return z.string().trim().transform((v) => (v === "" && !required ? 0 : v === "" ? NaN : Number(v))).pipe(z.int(range).min(f.min!, range).max(f.max!, range));
    }
    case "date": return z.iso.date(REQUIRED).transform((v) => new Date(`${v}T00:00:00Z`));
    case "datetime": return z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d/, REQUIRED).transform((v) => new Date(`${v.slice(0, 16)}:00Z`));
    case "time": return z.string().regex(/^(\d\d:\d\d)?$/, "Heure invalide.");
    case "url": return required ? url.refine(Boolean, REQUIRED) : url;
    case "video": return z.string().trim().refine((v) => !v || parseVideo(v) !== null, "Indiquez un lien YouTube ou Vimeo valide.");
    case "rows": {
      const row = z.object({ id: z.string().max(40).optional(), ...Object.fromEntries(f.columns!.map((c) => [c.name, columnSchema(c)])) });
      return z.string().transform((v, ctx) => {
        try { return JSON.parse(v || "[]") as unknown; } catch { ctx.addIssue("Liste invalide."); return z.NEVER; }
      }).pipe(z.array(row).max(100, "100 lignes au maximum."));
    }
    default: {
      const max = f.type === "markdown" ? 60_000 : f.type === "textarea" ? 2000 : 300;
      const text = z.string().trim().max(max, `${max} caractères au maximum.`);
      return required ? text.min(1, REQUIRED) : text;
    }
  }
}

export type AdminErrors = Record<string, string>;
export type Parsed = { ok: true; data: Record<string, unknown> } | { ok: false; errors: AdminErrors };

export function parseFields(fields: Field[], form: FormData): Parsed {
  const shape = Object.fromEntries(
    fields.flatMap((f): [string, z.ZodType][] =>
      f.bilingual ? [[`${f.name}Fr`, fieldSchema(f, Boolean(f.required))], [`${f.name}En`, fieldSchema(f, false)]] : [[f.name, fieldSchema(f, Boolean(f.required))]]),
  );
  // Un champ absent du formulaire vaut une saisie vide, sauf pour les cases à cocher.
  const checkboxes = new Set(fields.filter((f) => f.type === "checkbox").map((f) => f.name));
  const raw = Object.fromEntries(Object.keys(shape).map((k) => [k, form.get(k) ?? (checkboxes.has(k) ? undefined : "")]));
  const result = z.object(shape).safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  const errors: AdminErrors = {};
  for (const issue of result.error.issues) {
    const [name, row] = issue.path;
    errors[String(name)] ??= typeof row === "number" ? `Ligne ${row + 1} : ${issue.message}` : issue.message;
  }
  return { ok: false, errors };
}
