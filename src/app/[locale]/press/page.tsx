import Image from "next/image";
import { ContactForm } from "@/components/forms/contact-form";
import { Markdown, PageHead, Picture } from "@/components/site/parts";
import { pick, resolveLocale } from "@/i18n";
import { formatDate } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { mediaUrl } from "@/lib/storage-url";
import { getPartners, getPressItems } from "@/server/content";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "press", title: t.press.title, description: t.press.lead });
}

export default async function Press({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const [partners, items] = await Promise.all([getPartners(), getPressItems()]);
  const p = t.press;
  const of = (kind: string) => items.filter((i) => i.kind === kind);
  const photos = of("PHOTO").filter((i) => i.file);
  const link = (i: (typeof items)[number]) =>
    i.file && i.downloadable ? <a href={`${mediaUrl(i.file.key)}?download=1`} className="rule-link shrink-0">{p.download}</a>
      : i.externalUrl ? <a href={i.externalUrl} target="_blank" rel="noopener noreferrer" className="rule-link shrink-0">{p.open}</a> : null;
  return (
    <>
      <PageHead title={p.title}>{p.lead}</PageHead>
      <div className="shell space-y-28 pb-28">
        <section>
          <h2 className="title-section mb-10">{p.partners}</h2>
          {partners.length ? (
            <ul className="grid gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {partners.map((x) => (
                <li key={x.id} className="border-t border-line pt-6">
                  {x.logo && <Image src={mediaUrl(x.logo.key)} alt="" width={x.logo.width ?? 240} height={x.logo.height ?? 120} className="mb-5 h-16 w-auto object-contain" />}
                  <h3 className="text-2xl">{x.name}</h3>
                  <p className="mt-2 text-ash">{pick(x, "description", locale)}</p>
                  {x.url && <a href={x.url} target="_blank" rel="noopener noreferrer" className="rule-link mt-4 inline-block">{p.visit}</a>}
                </li>
              ))}
            </ul>
          ) : <p className="text-ash">{p.nonePartners}</p>}
        </section>
        {([["KIT", p.kit], ["RELEASE", p.releases]] as const).map(([kind, title]) => (
          <section key={kind} className="grid gap-8 lg:grid-cols-[1fr_2fr]">
            <h2 className="text-[clamp(2rem,4vw,3.6rem)]">{title}</h2>
            {of(kind).length ? (
              <ul className="border-t border-line">
                {of(kind).map((i) => (
                  <li key={i.id} className="border-b border-line py-7">
                    <div className="flex flex-wrap items-baseline justify-between gap-4"><h3 className="text-2xl">{pick(i, "title", locale)}</h3>{link(i)}</div>
                    <time dateTime={i.publishedAt.toISOString()} className="text-base text-ash">{formatDate(i.publishedAt, locale)}</time>
                    {pick(i, "text", locale) && <Markdown className="mt-4">{pick(i, "text", locale)}</Markdown>}
                  </li>
                ))}
              </ul>
            ) : <p className="self-center text-ash">{p.none}</p>}
          </section>
        ))}
        {photos.length > 0 && (
          <section>
            <h2 className="title-section mb-10">{p.photos}</h2>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((i) => <li key={i.id}><Picture media={i.file} alt={pick(i, "title", locale)} note="" sizes="(min-width:1024px) 33vw, 50vw" className="aspect-[4/5]" /><div className="mt-3 flex justify-between gap-4"><p>{pick(i, "title", locale)}</p>{link(i)}</div></li>)}
            </ul>
          </section>
        )}
      </div>
      <section className="bg-coal section">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <div><h2 className="title-section">{p.requests}</h2><p className="lead mt-6">{p.requestsText}</p></div>
          <ContactForm locale={locale} t={t} topic="INTERVIEW" />
        </div>
      </section>
    </>
  );
}
