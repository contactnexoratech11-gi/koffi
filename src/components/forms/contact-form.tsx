"use client";

import { Magnetic } from "@/components/motion/magnetic";
import { buttonClass } from "@/components/site/button";
import type { Dictionary } from "@/i18n/fr";
import type { Locale } from "@/i18n/routes";
import { submitContact } from "@/server/form-actions";
import { FormMessage, Guards, Select, TextArea, TextField } from "./fields";
import { useServerForm } from "./use-form";

export function ContactForm({ locale, t, topic = "GENERAL" }: { locale: Locale; t: Dictionary; topic?: "GENERAL" | "INTERVIEW" }) {
  const { state, pending, props } = useServerForm(submitContact);
  const c = t.contact;
  const common = { state, errors: t.errors };
  if (state.status === "done") {
    return <div role="status" className="border-l-2 border-leaf pl-6"><p className="title-block font-display">{c.done}</p><p className="lead mt-3">{c.doneText}</p></div>;
  }
  return (
    <form {...props} className="space-y-8">
      <Guards locale={locale} />
      <Select {...common} name="topic" label={c.topic} defaultValue={topic} options={Object.entries(c.topics)} required />
      <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
        <TextField {...common} name="name" label={c.name} autoComplete="name" required />
        <TextField {...common} name="organization" label={c.organization} autoComplete="organization" />
      </div>
      <TextField {...common} name="email" type="email" label={c.email} autoComplete="email" required />
      <TextArea {...common} name="message" label={c.message} required />
      <Magnetic><button disabled={pending} className={buttonClass()}>{pending ? t.common.sending : c.submit}</button></Magnetic>
      <FormMessage {...common} />
    </form>
  );
}
