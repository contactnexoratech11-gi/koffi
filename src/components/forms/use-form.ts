"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import type { FormState } from "@/server/form-actions";

/** Soumission sans remise à zéro : en cas d'erreur, la saisie reste en place et le premier champ fautif prend le focus. */
export function useServerForm(action: (state: FormState, form: FormData) => Promise<FormState>) {
  const [state, setState] = useState<FormState>({ status: "idle" });
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const onSubmit = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      start(async () => {
        try {
          setState(await action({ status: "idle" }, data));
        } catch {
          setState({ status: "error", message: "server" });
        }
      });
    },
    [action],
  );

  useEffect(() => {
    if (state.status === "error") form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  return { state, pending, reset: () => setState({ status: "idle" }), props: { ref: form, onSubmit, noValidate: true } };
}
