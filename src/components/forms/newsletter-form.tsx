"use client";

import { Magnetic } from "@/components/motion/magnetic";
import { buttonClass } from "@/components/site/button";
import type { Dictionary } from "@/i18n/fr";
import type { Locale } from "@/i18n/routes";
import { subscribe } from "@/server/form-actions";
import { Consent, FormMessage, Guards, TextField } from "./fields";
import { useServerForm } from "./use-form";

export function NewsletterForm({ locale, t }: { locale: Locale; t: Dictionary }) {
  const { state, pending, props } = useServerForm(subscribe);
  const n = t.newsletter;
  return (
    <div id="newsletter" className="scroll-mt-28">
      <h2 className="title-section">{n.title}</h2>
      <p className="lead mt-5">{n.text}</p>
      {state.status === "done" ? (
        <p role="status" className="mt-10 border-l-2 border-leaf pl-5 text-xl">{state.mail ? n.done : n.donePending}</p>
      ) : (
        <form {...props} className="mt-10 max-w-xl space-y-6">
          <Guards locale={locale} />
          <TextField name="email" type="email" autoComplete="email" required label={n.label} state={state} errors={t.errors} />
          <Consent label={n.consent} state={state} errors={t.errors} />
          <Magnetic><button disabled={pending} className={buttonClass()}>{pending ? t.common.sending : n.submit}</button></Magnetic>
          <FormMessage state={state} errors={t.errors} />
        </form>
      )}
    </div>
  );
}
