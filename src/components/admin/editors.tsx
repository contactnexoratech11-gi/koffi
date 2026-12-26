"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { RowColumn } from "@/admin/resources";
import { FieldShell, useFieldError } from "./form";

/** Texte mis en forme par boutons, avec aperçu. Aucune syntaxe à connaître. */
export function MarkdownField({ defaultValue, rows = 14, ...shell }: { name: string; label: string; help?: string; required?: boolean; defaultValue: string; rows?: number }) {
  const [value, setValue] = useState(defaultValue);
  const [preview, setPreview] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);

  const wrap = (before: string, after = "", block = false) => {
    const el = area.current!;
    const { selectionStart: a, selectionEnd: b } = el;
    const text = value.slice(a, b) || (block ? "Texte" : "texte");
    const lead = block && a > 0 && !value.slice(0, a).endsWith("\n\n") ? (value.slice(0, a).endsWith("\n") ? "\n" : "\n\n") : "";
    const body = block ? text.split("\n").map((l) => before + l).join("\n") : before + text + after;
    // execCommand conserve l'annulation (Ctrl+Z), contrairement à une affectation directe.
    el.focus();
    if (!document.execCommand("insertText", false, lead + body)) setValue(value.slice(0, a) + lead + body + value.slice(b));
  };
  const tools: [string, () => void][] = [
    ["Intertitre", () => wrap("## ", "", true)], ["Gras", () => wrap("**", "**")], ["Italique", () => wrap("*", "*")],
    ["Liste", () => wrap("- ", "", true)], ["Citation", () => wrap("> ", "", true)], ["Lien", () => wrap("[", "](https://)")],
  ];

  return (
    <FieldShell {...shell}>
      {(aria) => (
        <div className="rounded border border-line">
          <div className="flex flex-wrap gap-1 border-b border-line p-1.5">
            {tools.map(([label, run]) => <button key={label} type="button" disabled={preview} onClick={run} className="min-h-9 rounded px-3 hover:bg-raise">{label}</button>)}
            <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)} className="ml-auto min-h-9 rounded px-3 text-mint hover:bg-raise">{preview ? "Modifier" : "Aperçu"}</button>
          </div>
          <textarea {...aria} ref={area} value={value} onChange={(e) => setValue(e.target.value)} rows={rows} hidden={preview} className="input block !rounded-none !border-0" />
          {preview && <div className="preview min-h-60 p-4"><ReactMarkdown disallowedElements={["img"]}>{value || "*Aucun texte.*"}</ReactMarkdown></div>}
        </div>
      )}
    </FieldShell>
  );
}

type RowValue = Record<string, string> & { _key: string };
let counter = 0;
const nextKey = () => `r${counter++}`;

export function RowsField({ name, label, columns, value }: { name: string; label: string; columns: RowColumn[]; value: Record<string, string>[] }) {
  const [rows, setRows] = useState<RowValue[]>(() => value.map((r, i) => ({ ...r, _key: `v${i}` }) as RowValue));
  const error = useFieldError(name);
  const set = (i: number, key: string, v: string) => setRows((all) => all.map((r, n) => (n === i ? { ...r, [key]: v } : r)));
  const move = (i: number, by: number) => setRows((all) => { const next = [...all]; const [r] = next.splice(i, 1); next.splice(i + by, 0, r!); return next; });
  const add = () => setRows((all) => [...all, { ...Object.fromEntries(columns.map((c) => [c.name, c.options?.[0]?.[0] ?? ""])), _key: nextKey() } as RowValue]);
  return (
    <fieldset>
      <legend className="mb-2">{label}</legend>
      <input type="hidden" name={name} value={JSON.stringify(rows.map(({ _key, ...r }) => r))} />
      <ol className="space-y-3">
        {rows.map((row, i) => (
          <li key={row._key} className="flex flex-wrap items-end gap-2 rounded border border-line p-3">
            <span className="w-6 self-center text-ash">{i + 1}</span>
            {columns.map((c) => (
              <label key={c.name} className="min-w-32 flex-1">
                <span className="mb-1 block text-ash">{c.label}</span>
                {c.type === "select" ? (
                  <select className="input" value={row[c.name] ?? ""} onChange={(e) => set(i, c.name, e.target.value)}>{c.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                ) : (
                  <input className="input" type={c.type === "url" ? "url" : "text"} inputMode={c.type === "number" ? "decimal" : undefined} value={row[c.name] ?? ""} onChange={(e) => set(i, c.name, e.target.value)} />
                )}
              </label>
            ))}
            <div className="flex gap-1">
              <button type="button" className="btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Monter la ligne ${i + 1}`}>Monter</button>
              <button type="button" className="btn btn-danger" onClick={() => setRows((all) => all.filter((_, n) => n !== i))} aria-label={`Retirer la ligne ${i + 1}`}>Retirer</button>
            </div>
          </li>
        ))}
      </ol>
      {error && <p role="alert" tabIndex={-1} aria-invalid className="mt-2 text-alert">{error}</p>}
      <button type="button" className="btn mt-3" onClick={add}>Ajouter une ligne</button>
    </fieldset>
  );
}
