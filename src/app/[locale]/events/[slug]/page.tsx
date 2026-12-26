import Link from "next/link";
import { notFound } from "next/navigation";
import { Tilt } from "@/components/motion/tilt";
import { ButtonLink } from "@/components/site/button";
import { Markdown, Picture } from "@/components/site/parts";
import { pick, resolveLocale } from "@/i18n";
import { href } from "@/i18n/routes";
import { env } from "@/lib/env";
import { formatDate, formatPrice, isoDate, jsonLd, today } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { mediaUrl } from "@/lib/storage-url";
import { getEvent } from "@/server/content";

type Props = { params: Promise<{ locale: string; slug: string }> };
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await resolveLocale(params);
  const e = await getEvent((await params).slug);
  return e ? pageMeta({ locale, route: "events", slug: e.slug, title: pick(e, "title", locale), description: `${formatDate(e.date, locale)}, ${[e.venue, e.city, e.country].filter(Boolean).join(", ")}`, image: e.poster }) : {};
}

export default async function EventPage({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const e = await getEvent((await params).slug);
  if (!e) notFound();
  const v = t.events;
  const title = pick(e, "title", locale);
  const description = pick(e, "description", locale);
  const cancelled = e.status === "CANCELLED";
  const open = !cancelled && e.date >= today();
  const facts = [[v.date, formatDate(e.date, locale, { dateStyle: "full" })], [v.time, e.time], [v.place, `${e.city}, ${e.country}`], [v.venue, e.venue], [v.organizer, e.organizer]].filter(([, value]) => value);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "MusicEvent", name: title, startDate: isoDate(e.date) + (/^\d\d:\d\d$/.test(e.time) ? `T${e.time}` : ""), url: env.siteUrl + href(locale, "events", e.slug),
        eventStatus: `https://schema.org/${cancelled ? "EventCancelled" : "EventScheduled"}`, performer: { "@type": "MusicGroup", name: "Koffi Olomidé" },
        location: { "@type": "Place", name: e.venue || e.city, address: { "@type": "PostalAddress", addressLocality: e.city, addressCountry: e.country } },
        ...(e.organizer && { organizer: { "@type": "Organization", name: e.organizer } }), ...(e.poster && { image: env.siteUrl + mediaUrl(e.poster.key) }),
      })} />
      <article className="shell grid gap-14 pb-32 pt-36 lg:grid-cols-[1.3fr_1fr] lg:gap-24 lg:pt-44">
        <div>
          <Link href={href(locale, "events")} className="rule-link text-ash">{v.title}</Link>
          {cancelled && <p className="mt-8 text-xl text-[#ff9d8a]">{v.cancelled}</p>}
          <h1 className="mt-8 text-[clamp(2.8rem,7.5vw,7rem)] leading-[0.92] tracking-[-0.04em]">{title}</h1>
          <dl className="mt-12 border-t border-line">
            {facts.map(([label, value]) => <div key={label} className="grid gap-x-6 border-b border-line py-4 text-lg sm:grid-cols-[10rem_1fr]"><dt className="text-ash">{label}</dt><dd className="first-letter:uppercase">{value}</dd></div>)}
          </dl>
          {description && <Markdown className="mt-12">{description}</Markdown>}
          {open && (
            <section className="mt-16">
              <h2 className="title-block">{v.tickets}</h2>
              {e.tiers.length > 0 && (
                <ul className="mt-6 border-t border-line">
                  {e.tiers.map((tier) => {
                    const url = tier.url || e.ticketUrl;
                    const buyable = url && (tier.availability === "AVAILABLE" || tier.availability === "LIMITED");
                    return (
                      <li key={tier.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line py-5">
                        <div><p className="text-xl">{tier.name}</p><p className="text-ash">{v.availability[tier.availability]}</p></div>
                        <div className="flex items-center gap-6"><p className="font-display text-2xl text-mint">{tier.price ? formatPrice(tier.price.toNumber(), tier.currency, locale) : <span className="font-sans text-base text-ash">{v.onRequest}</span>}</p>{buyable && <ButtonLink href={url} external>{v.buy}</ButtonLink>}</div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {e.ticketUrl && !e.tiers.length && <div className="mt-6"><ButtonLink href={e.ticketUrl} external>{v.buy}</ButtonLink></div>}
              <p className="mt-6 max-w-xl text-base text-ash">{e.ticketUrl || e.tiers.some((x) => x.url) ? v.ticketNote : v.noTickets}</p>
            </section>
          )}
        </div>
        <Tilt className="self-start lg:sticky lg:top-28"><Picture media={e.poster} alt={`${v.poster}, ${title}`} note={t.common.placeholder} sizes="(min-width:1024px) 40vw, 100vw" priority className="aspect-[3/4]" /></Tilt>
      </article>
    </>
  );
}
