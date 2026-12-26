import Link from "next/link";
import { ContactForm } from "@/components/forms/contact-form";
import { PageHead } from "@/components/site/parts";
import { resolveLocale } from "@/i18n";
import { href } from "@/i18n/routes";
import { pageMeta } from "@/lib/seo";
import { getSite } from "@/server/content";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "contact", title: t.contact.title, description: t.contact.lead });
}

export default async function Contact({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const c = await getSite("contact");
  return (
    <>
      <PageHead title={t.contact.title}>{t.contact.lead}</PageHead>
      <section className="shell grid gap-16 pb-32 lg:grid-cols-[1fr_1.7fr] lg:gap-24">
        <aside className="space-y-8">
          <div>
            <h2 className="title-block mb-4">{t.contact.direct}</h2>
            {c.email || c.phone || c.address ? (
              <address className="space-y-2 text-lg not-italic">
                {c.email && <a href={`mailto:${c.email}`} className="block break-all hover:text-mint">{c.email}</a>}
                {c.phone && <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="block hover:text-mint">{c.phone}</a>}
                {c.address && <p className="whitespace-pre-line text-ash">{c.address}</p>}
              </address>
            ) : <p className="text-ash">{t.contact.noDirect}</p>}
          </div>
          <p>{t.contact.bookingHint} <Link href={href(locale, "booking")} className="rule-link text-mint">{t.nav.booking}</Link></p>
        </aside>
        <ContactForm locale={locale} t={t} />
      </section>
    </>
  );
}
