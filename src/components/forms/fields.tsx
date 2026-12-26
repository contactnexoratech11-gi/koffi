"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import type { Dictionary } from "@/i18n/fr";
import type { FormState } from "@/server/form-actions";

type Errors = Dictionary["errors"];
type Common = { name: string; label: string; state: FormState; errors: Errors; required?: boolean; hint?: string; wide?: boolean; requiredLabel?: string };

function Wrap({ name, label, state, errors, hint, wide, required, children }: Common & { children: (props: { id: string; name: string; required?: boolean; "aria-invalid"?: true; "aria-describedby"?: string; className: string }) => ReactNode }) {
  const key = state.status === "error" ? state.fields?.[name] : undefined;
  const id = `${useId()}-${name}`;
  const described = [hint && `${id}-hint`, key && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={wide ? "md:col-span-2" : ""}>
      <label htmlFor={id} className="text-ash">{label}{required && <span aria-hidden className="text-leaf"> *</span>}</label>
      {children({ id, name, required, "aria-invalid": key ? true : undefined, "aria-describedby": described, className: "field text-lg" })}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-base text-ash">{hint}</p>}
      {key && <p id={`${id}-error`} className="mt-1.5 text-base text-[#ff9d8a]">{errors[key]}</p>}
    </div>
  );
}

export function TextField({ type = "text", autoComplete, min, ...common }: Common & { type?: string; autoComplete?: string; min?: string }) {
  return <Wrap {...common}>{(p) => <input {...p} type={type} autoComplete={autoComplete} min={min} />}</Wrap>;
}
export function TextArea({ rows = 5, ...common }: Common & { rows?: number }) {
  return <Wrap {...common}>{(p) => <textarea {...p} rows={rows} />}</Wrap>;
}
export function Select({ options, placeholder, defaultValue = "", ...common }: Common & { options: [string, string][]; placeholder?: string; defaultValue?: string }) {
  return (
    <Wrap {...common}>
      {(p) => <select {...p} defaultValue={defaultValue}>{placeholder && <option value="">{placeholder}</option>}{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
    </Wrap>
  );
}

export function Consent({ label, state, errors }: { label: string; state: FormState; errors: Errors }) {
  const key = state.status === "error" ? state.fields?.consent : undefined;
  return (
    <div>
      <label className="flex gap-4 text-base text-ash">
        <input type="checkbox" name="consent" required aria-invalid={key ? true : undefined} className="mt-1 size-5 shrink-0 accent-leaf" /><span>{label}</span>
      </label>
      {key && <p className="mt-1.5 text-base text-[#ff9d8a]">{errors[key]}</p>}
    </div>
  );
}

/** Langue, champ piège et temps de remplissage, communs à tous les formulaires publics. */
export function Guards({ locale }: { locale: string }) {
  const start = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    start.current = performance.now();
    const form = input.current!.form!;
    const stamp = () => { input.current!.value = String(Math.round(performance.now() - start.current)); };
    form.addEventListener("submit", stamp, true);
    return () => form.removeEventListener("submit", stamp, true);
  }, []);
  return (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="elapsed" ref={input} defaultValue="0" />
      <div aria-hidden className="absolute -left-[999rem]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    </>
  );
}

export function FormMessage({ state, errors }: { state: FormState; errors: Errors }) {
  return <p role="alert" className="min-h-7 text-[#ff9d8a]">{state.status === "error" && errors[state.message]}</p>;
}
