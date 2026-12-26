"use client";

import { useEffect, useRef } from "react";
import { Magnetic } from "@/components/motion/magnetic";
import { buttonClass } from "@/components/site/button";
import type { Dictionary } from "@/i18n/fr";
import type { Locale } from "@/i18n/routes";
import { submitBooking } from "@/server/form-actions";
import { Consent, FormMessage, Guards, Select, TextArea, TextField } from "./fields";
import { useServerForm } from "./use-form";

export function BookingForm({ locale, t }: { locale: Locale; t: Dictionary }) {
  const { state, pending, reset, props } = useServerForm(submitBooking);
  const done = useRef<HTMLDivElement>(null);
  const b = t.booking;
  const common = { state, errors: t.errors };

  useEffect(() => {
    if (state.status === "done") done.current?.focus();
  }, [state]);

  if (state.status === "done") {
    return (
      <div ref={done} tabIndex={-1} role="status" className="bg-leaf p-8 text-ink outline-none md:p-14">
        <h2 className="title-section">{b.done}</h2>
        <p className="mt-8 text-lg">{b.reference}</p>
        <p className="font-display text-[clamp(1.9rem,5vw,4rem)] leading-none tracking-tight" data-reference>{state.reference}</p>
        <p className="mt-8 max-w-xl text-lg">{b.doneText}</p>
        {state.mail && <p className="mt-3 text-lg">{b.doneMail} {state.email}.</p>}
        <button type="button" onClick={reset} className="mt-8 min-h-11 underline underline-offset-4">{b.another}</button>
      </div>
    );
  }

  return (
    <form {...props} className="space-y-16">
      <Guards locale={locale} />
      <fieldset>
        <legend className="title-block mb-8 font-display">{b.you}</legend>
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          <TextField {...common} name="fullName" label={b.fullName} autoComplete="name" required />
          <TextField {...common} name="organization" label={b.organization} autoComplete="organization" />
          <TextField {...common} name="email" type="email" label={b.email} autoComplete="email" required />
          <TextField {...common} name="phone" type="tel" label={b.phone} hint={b.phoneHint} autoComplete="tel" required />
          <TextField {...common} name="whatsapp" type="tel" label={b.whatsapp} />
        </div>
      </fieldset>
      <fieldset>
        <legend className="title-block mb-8 font-display">{b.project}</legend>
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          <Select {...common} name="serviceType" label={b.serviceType} placeholder={b.choose} options={Object.entries(b.services)} required />
          <TextField {...common} name="eventDate" type="date" label={b.eventDate} required />
          <TextField {...common} name="country" label={b.country} autoComplete="country-name" required />
          <TextField {...common} name="city" label={b.city} required />
          <TextField {...common} name="venue" label={b.venue} />
          <TextField {...common} name="budget" label={b.budget} hint={b.budgetHint} required />
          <TextArea {...common} name="description" label={b.description} hint={b.descriptionHint} rows={6} required wide />
        </div>
      </fieldset>
      <div className="space-y-6">
        <Consent label={b.consent} {...common} />
        <Magnetic><button disabled={pending} className={buttonClass()}>{pending ? t.common.sending : b.submit}</button></Magnetic>
        <FormMessage {...common} />
      </div>
    </form>
  );
}
