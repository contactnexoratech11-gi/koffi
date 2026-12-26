import Image from "next/image";
import Link from "next/link";
import { Clips } from "@/components/site/clips";
import { Vinyl } from "@/components/motion/vinyl";
import { ButtonLink } from "@/components/site/button";
import { Crate, CrateItem } from "@/components/site/crate";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { ArticleRow, Empty, EventRow } from "@/components/site/parts";
import { Sleeve } from "@/components/site/sleeve";
import { resolveLocale } from "@/i18n";
import { href } from "@/i18n/routes";
import { env } from "@/lib/env";
import { jsonLd } from "@/lib/format";
import { SOCIALS } from "@/lib/site-content";
import { mediaUrl } from "@/lib/storage-url";
import { galleryView } from "@/server/views";
import { getGallery, getLatestArticles, getMedia, getReleases, getSite, getUpcomingEvents } from "@/server/content";
import { latestClips } from "@/server/youtube";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await resolveLocale(params);
  const [hero, contact, articles, releases, events, gallery] = await Promise.all([
    getSite("hero"), getSite("contact"), getLatestArticles(4), getReleases(), getUpcomingEvents(4), getGallery(6),
  ]);
  const clips = (await latestClips(contact.youtube)).slice(0, 7);
  const photo = await getMedia(hero.imageId);
  const text = (key: "tagline" | "intro" | "statement") => (locale === "en" && hero[`${key}En`]) || hero[`${key}Fr`];
  const featured = releases.filter((r) => r.featured);
  const crate = (featured.length ? featured : releases).slice(0, 14).reverse();
  const [first, ...rest] = articles;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "MusicGroup", name: "Koffi Olomidé", url: `${env.siteUrl}/${locale}`, description: text("intro"),
        genre: ["Rumba congolaise", "Soukous", "Ndombolo"], ...(photo && { image: env.siteUrl + mediaUrl(photo.key) }), sameAs: SOCIALS.map(([k]) => contact[k]).filter(Boolean),
      })} />

      <section className="relative isolate flex min-h-svh flex-col justify-end overflow-hidden pb-10 pt-28 md:pb-14">
        {photo ? (
          <div className={`gilded hero-fade absolute -z-10 ${(photo.height ?? 0) >= (photo.width ?? 1) * 0.9 ? "inset-x-0 top-0 h-[62svh] md:left-auto md:h-full md:w-[62vw]" : "inset-0"}`}>
            <Image src={mediaUrl(photo.key)} alt={(locale === "en" && photo.altEn) || photo.altFr || "Koffi Olomidé"} fill priority sizes="(min-width: 768px) 62vw, 100vw" className="object-cover object-[50%_20%]" />
          </div>
        ) : (
          <Vinyl className="absolute -right-[42vw] top-[4svh] -z-10 size-[135vw] md:-right-[9vw] md:top-1/2 md:size-[min(82vw,118svh)] md:-translate-y-[54%]" />
        )}
        <div className="shell">
          <h1 className="font-display text-[clamp(4.2rem,13.4vw,14rem)] leading-[0.86] tracking-[-0.055em]">
            <span className="rise block">Koffi</span>
            <em className="rise block pb-[0.08em] text-mint" style={{ animationDelay: "0.14s" }}>Olomidé</em>
          </h1>
          {hero.epithet && <p className="rise fade-text-light mt-4 inline-block pr-1 font-display text-[clamp(1.3rem,3.4vw,3.4rem)] uppercase leading-[1.05] !tracking-[0.02em]" style={{ animationDelay: "0.24s" }}>{hero.epithet}</p>}
          <div className="mt-6 grid items-end gap-8 md:mt-8 lg:grid-cols-[1fr_auto]">
            <div className="rise max-w-xl" style={{ animationDelay: "0.35s" }}>
              <p className="font-display text-2xl italic">{text("tagline")}</p>
              <p className="mt-3 text-lg text-[#d2cfc8]">{text("intro")}</p>
            </div>
            <div className="rise flex flex-wrap gap-4" style={{ animationDelay: "0.5s" }}>
              <ButtonLink href={href(locale, "biography")}>{t.home.discover}</ButtonLink>
              <ButtonLink href={href(locale, "booking")} variant="line">{t.home.booking}</ButtonLink>
            </div>
          </div>
          {!photo && <p className="mt-8 text-base text-ash">{t.common.photoPending}</p>}
        </div>
      </section>

      {text("statement") && (
        <section className="relative isolate overflow-hidden">
          {photo && <Vinyl className="absolute -right-[60vw] top-1/2 -z-10 size-[120vw] -translate-y-1/2 opacity-60 md:-right-[20vw] md:size-[52vw] md:opacity-100" />}
          <div className="shell section">
          <p className="max-w-[23ch] font-display text-[clamp(2.1rem,5.3vw,5.4rem)] leading-[1.04] tracking-[-0.03em] text-pretty md:max-w-[21ch]">{text("statement")}</p>
          <p className="mt-10"><Link href={href(locale, "biography")} className="rule-link text-lg">{t.home.bio}</Link></p>
          </div>
        </section>
      )}

      {crate.length > 0 && (
        <section className="fade-section overflow-hidden py-[clamp(5rem,9vw,8.5rem)]">
          <div className="shell flex flex-wrap items-end justify-between gap-x-16 gap-y-5">
            <h2 className="title-section">{t.home.discography}</h2>
            <p className="lead max-w-md">{t.home.discographyText}</p>
          </div>
          <Crate label={t.common.drag} previous={t.common.previous} next={t.common.next}>
            {crate.map((r) => (
              <CrateItem key={r.id} href={href(locale, "discography", r.slug)} title={r.title} year={r.year} listen={r.links.length ? t.common.listen : t.common.viewAlbum}>
                <Sleeve title={r.title} year={r.year} slug={r.slug} cover={r.cover} note={t.common.placeholder} sizes="23rem" />
              </CrateItem>
            ))}
          </Crate>
          <p className="mt-6 text-center"><Link href={href(locale, "discography")} className="rule-link text-lg">{t.common.seeAll}</Link></p>
        </section>
      )}

      {clips.length > 0 && (
        <section className="shell pt-[clamp(5rem,11vw,10.5rem)]">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <h2 className="title-section">{t.music.videos}</h2>
            <Link href={href(locale, "music")} className="rule-link text-lg">{t.common.seeAll}</Link>
          </div>
          <Clips clips={clips} play={t.common.play} note={t.gallery.videoNote} />
        </section>
      )}

      <section className="shell section">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
          <h2 className="title-section">{t.home.events}</h2>
          {events.length > 0 && <Link href={href(locale, "events")} className="rule-link text-lg">{t.common.seeAll}</Link>}
        </div>
        {events.length ? <ul>{events.map((e) => <EventRow key={e.id} event={e} locale={locale} />)}</ul> : (
          <Empty title={t.events.empty} text={t.events.emptyText}><a href="#newsletter" className="rule-link">{t.nav.newsletter}</a></Empty>
        )}
      </section>

      {first && (
        <section className="shell pb-[clamp(5rem,11vw,10.5rem)]">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <h2 className="title-section">{t.home.news}</h2>
            <Link href={href(locale, "news")} className="rule-link text-lg">{t.common.seeAll}</Link>
          </div>
          <div className={`grid gap-14 ${rest.length ? "lg:grid-cols-[1.25fr_1fr] lg:gap-20" : "max-w-4xl"}`}>
            <ArticleRow article={first} locale={locale} large />
            {rest.length > 0 && <div className="space-y-12">{rest.map((a) => <ArticleRow key={a.id} article={a} locale={locale} />)}</div>}
          </div>
        </section>
      )}

      {gallery.length > 0 && (
        <section className="shell pb-[clamp(5rem,11vw,10.5rem)]">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <h2 className="title-section">{t.home.gallery}</h2>
            <Link href={href(locale, "gallery")} className="rule-link text-lg">{t.common.seeAll}</Link>
          </div>
          <GalleryGrid items={gallery.map((g) => galleryView(g, locale))} categories={[]} filters={false} t={{ common: t.common, gallery: t.gallery }} />
        </section>
      )}

      <section className="fade-band text-white">
        <div className="shell grid gap-10 py-[clamp(5rem,10vw,9rem)] lg:grid-cols-[1.6fr_1fr] lg:items-end">
          <h2 className="title-page !text-[clamp(2.8rem,8vw,8rem)]">{t.home.bookingTitle}</h2>
          <div>
            <p className="mb-8 max-w-md text-xl leading-relaxed">{t.home.bookingText}</p>
            <ButtonLink href={href(locale, "booking")} >{t.home.bookingCta}</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
