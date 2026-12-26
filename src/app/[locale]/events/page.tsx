import Form from "next/form";
import Link from "next/link";
import { z } from "zod";
import { buttonClass } from "@/components/site/button";
import { Empty, EventRow, PageHead } from "@/components/site/parts";
import { resolveLocale } from "@/i18n";
import { href } from "@/i18n/routes";
import { pageMeta } from "@/lib/seo";
import { searchEvents } from "@/server/content";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "events", title: t.events.title });
}

export default async function Events({ params, searchParams }: Props) {
  const { locale, t } = await resolveLocale(params);
  const query = await searchParams;
  const one = (key: string) => String([query[key]].flat()[0] ?? "").slice(0, 100);
  const day = (key: string) => (z.iso.date().safeParse(one(key)).success ? new Date(`${one(key)}T00:00:00Z`) : null);
  const past = one("v") === "past";
  const country = one("country");
  const [from, to] = [day("from"), day("to")];
  const { items, countries } = await searchEvents({ past, country, from, to });
  const base = href(locale, "events");
  const filtered = Boolean(country || from || to);
  return (
    <>
      <PageHead title={t.events.title} />
      <section className="shell pb-32">
        <nav aria-label={t.events.title} className="mb-10 flex gap-10 font-display text-[clamp(1.7rem,3vw,2.6rem)]">
          {([[base, t.events.upcoming, !past], [`${base}?v=past`, t.events.past, past]] as const).map(([url, label, on]) => (
            <Link key={url} href={url} aria-current={on ? "page" : undefined} className="py-1 text-ash hover:text-white aria-[current]:italic aria-[current]:text-leaf">{label}</Link>
          ))}
        </nav>
        {(countries.length > 0 || filtered) && (
          <Form key={`${past}${country}${one("from")}${one("to")}`} action={base} className="mb-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
            {past && <input type="hidden" name="v" value="past" />}
            <label><span className="text-ash">{t.events.country}</span><select name="country" defaultValue={country} className="field"><option value="">{t.events.allCountries}</option>{countries.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="text-ash">{t.events.from}</span><input type="date" name="from" defaultValue={one("from")} className="field" /></label>
            <label><span className="text-ash">{t.events.to}</span><input type="date" name="to" defaultValue={one("to")} className="field" /></label>
            <button className={buttonClass("line")}>{t.common.filter}</button>
          </Form>
        )}
        {items.length ? <ul>{items.map((e) => <EventRow key={e.id} event={e} locale={locale} />)}</ul> : (
          <Empty title={filtered ? t.common.noResult : past ? t.events.emptyPast : t.events.empty} text={filtered || past ? undefined : t.events.emptyText}>
            {filtered ? <Link href={past ? `${base}?v=past` : base} className="rule-link">{t.common.reset}</Link> : <a href="#newsletter" className="rule-link">{t.nav.newsletter}</a>}
          </Empty>
        )}
      </section>
    </>
  );
}
