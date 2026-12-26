"use client";

import { createContext, useActionState, useContext, useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { AdminState } from "@/admin/content-actions";
import type { AdminErrors } from "@/admin/parse";

type State = AdminState & { password?: string };
const Errors = createContext<AdminErrors>({});
export const useFieldError = (name: string) => useContext(Errors)[name];

export function ActionForm({ action, submit, children, extra, className = "space-y-5" }: { action: (state: State, form: FormData) => Promise<State>; submit: string; children: ReactNode; extra?: ReactNode; className?: string }) {
  const [state, dispatch] = useActionState(action, {});
  const [pending, start] = useTransition();
  const [dirty, setDirty] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.errors) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Envoi manuel : en cas d'erreur, React ne vide pas la saisie.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setDirty(false);
    start(() => dispatch(data));
  };

  return (
    <Errors value={state.errors ?? {}}>
      <form ref={form} onSubmit={onSubmit} onChange={() => setDirty(true)} className={className} noValidate>
        {children}
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn btn-main" disabled={pending}>{pending ? "Un instant…" : submit}</button>
          {extra}
          <p role="status" className={state.error ? "text-alert" : "text-okay"}>{!pending && (state.error ?? state.ok)}</p>
        </div>
        {state.password && (
          <div className="border-l-2 border-leaf pl-4">
            <p>Mot de passe temporaire, affiché une seule fois :</p>
            <p className="select-all font-mono text-xl text-mint" data-temp-password>{state.password}</p>
            <p className="text-ash">Transmettez-le par un canal sûr. Il devra être changé à la première connexion.</p>
          </div>
        )}
      </form>
    </Errors>
  );
}

export function FieldShell({ name, label, help, required, children }: { name: string; label: string; help?: string; required?: boolean; children: (aria: { id: string; name: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const error = useFieldError(name);
  const id = `a-${name}`;
  const described = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block">{label}{required && <span className="text-leaf" aria-hidden> *</span>}</label>
      {children({ id, name, "aria-invalid": error ? true : undefined, "aria-describedby": described })}
      {help && <p id={`${id}-help`} className="mt-1 text-ash">{help}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-alert">{error}</p>}
    </div>
  );
}

export function Input({ type = "text", defaultValue, autoComplete = "off", min, max, step, ...shell }: { name: string; label: string; type?: string; defaultValue?: string; autoComplete?: string; help?: string; required?: boolean; min?: number; max?: number; step?: string }) {
  return <FieldShell {...shell}>{(aria) => <input {...aria} type={type} defaultValue={defaultValue} autoComplete={autoComplete} min={min} max={max} step={step} required={shell.required} className="input" />}</FieldShell>;
}

/** Action destructrice : confirmation explicite dans la page, nommée d'après l'objet. */
export function ConfirmButton({ action, label, question, className = "btn btn-danger" }: { action: () => Promise<AdminState>; label: string; question: string; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = () => start(async () => {
    const result = await action();
    if (result?.error) return setError(result.error);
    dialog.current?.close();
    router.refresh();
  });
  return (
    <>
      <button type="button" className={className} onClick={() => { setError(undefined); dialog.current?.showModal(); }}>{label}</button>
      <dialog ref={dialog} className="panel m-auto max-w-md text-[#f5f3ee] backdrop:bg-ink/80">
        <p className="text-lg">{question}</p>
        {error && <p role="alert" className="mt-3 text-alert">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn" onClick={() => dialog.current?.close()}>Annuler</button>
          <button type="button" className="btn btn-danger" disabled={pending} onClick={run}>{label}</button>
        </div>
      </dialog>
    </>
  );
}

type Shell = { name: string; label: string; help?: string; required?: boolean };

export function TextArea({ rows = 4, defaultValue, ...shell }: Shell & { rows?: number; defaultValue?: string }) {
  return <FieldShell {...shell}>{(aria) => <textarea {...aria} rows={rows} defaultValue={defaultValue} className="input" />}</FieldShell>;
}

export function SelectField({ options, defaultValue, className = "", ...shell }: Shell & { options: [string, string][]; defaultValue?: string; className?: string }) {
  return (
    <FieldShell {...shell}>
      {(aria) => <select {...aria} defaultValue={defaultValue} className={`input ${className}`}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
    </FieldShell>
  );
}
