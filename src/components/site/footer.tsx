import Link from "next/link";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { getDictionary } from "@/server/texts";
import { href, type Locale, type RouteKey } from "@/i18n/routes";
import { SOCIALS } from "@/lib/site-content";
import { getSite } from "@/server/content";

export async function Footer({ locale }: { locale: Locale }) {
  const t = await getDictionary(locale);
  const contact = await getSite("contact");
  const socials = SOCIALS.filter(([key]) => contact[key]);
  const pages: RouteKey[] = ["biography", "music", "discography", "news", "events", "gallery", "press", "booking", "contact"];
  return (
    <footer className="fade-foot border-t border-line">
      <div className="shell grid gap-14 py-16 md:py-20 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
        <NewsletterForm locale={locale} t={t} />
        <div className="grid grid-cols-2 gap-8 sm:gap-12">
          <nav aria-label={t.common.menu}>
            <ul className="space-y-1">
              {pages.map((key) => (
                <li key={key}><Link href={href(locale, key)} className="inline-block py-1 text-ash transition-colors hover:text-mint">{t.nav[key]}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="space-y-6">
            {socials.length > 0 && (
              <ul aria-label={t.common.follow} className="space-y-1">
                {socials.map(([key, label]) => (
                  <li key={key}><a href={contact[key]} target="_blank" rel="noopener noreferrer me" className="inline-block py-1 text-ash hover:text-mint">{label}</a></li>
                ))}
              </ul>
            )}
            <address className="not-italic text-ash">
              {contact.email ? <a href={`mailto:${contact.email}`} className="break-all hover:text-mint">{contact.email}</a> : <Link href={href(locale, "contact")} className="rule-link">{t.contact.direct}</Link>}
              {contact.phone && <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="mt-1 block hover:text-mint">{contact.phone}</a>}
            </address>
          </div>
        </div>
      </div>
      <div className="shell overflow-hidden">
        <p aria-hidden className="whitespace-nowrap font-display fade-text pb-[0.12em] text-[13.4vw] leading-[0.95] tracking-[-0.05em] 2xl:text-[13rem]">Koffi <em>Olomidé</em></p>
      </div>
      <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-8 text-base text-ash">
        <p>© {new Date().getFullYear()} Koffi Olomidé, {t.common.rights.charAt(0).toLowerCase() + t.common.rights.slice(1)}</p>
        <ul className="flex flex-wrap gap-x-8">
          {(["legal", "privacy"] as const).map((key) => <li key={key}><Link href={href(locale, key)} className="inline-block py-2 hover:text-mint">{t.nav[key]}</Link></li>)}
        </ul>
        <p className="text-[10px]">AMSUS TECH, Beyond Technology</p>
      </div>
    </footer>
  );
}
