import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleRow, Markdown, Picture } from "@/components/site/parts";
import { Share } from "@/components/site/share";
import { VideoPlayer } from "@/components/site/video-player";
import { pick, resolveLocale } from "@/i18n";
import { href } from "@/i18n/routes";
import { env } from "@/lib/env";
import { formatDate, jsonLd, parseVideo } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { mediaUrl } from "@/lib/storage-url";
import { getArticle, getRelatedArticles } from "@/server/content";

type Props = { params: Promise<{ locale: string; slug: string }> };
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await resolveLocale(params);
  const a = await getArticle((await params).slug);
  return a ? pageMeta({ locale, route: "news", slug: a.slug, title: pick(a, "title", locale), description: pick(a, "summary", locale), image: a.image, type: "article" }) : {};
}

export default async function ArticlePage({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const a = await getArticle((await params).slug);
  if (!a) notFound();
  const related = await getRelatedArticles(a);
  const title = pick(a, "title", locale);
  const url = env.siteUrl + href(locale, "news", a.slug);
  const video = parseVideo(a.videoUrl);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "NewsArticle", headline: title, datePublished: a.publishedAt, dateModified: a.updatedAt, url, inLanguage: locale,
        author: { "@type": "Organization", name: "Koffi Olomidé" }, ...(a.image && { image: env.siteUrl + mediaUrl(a.image.key) }),
      })} />
      <article className="shell pb-24 pt-40 md:pt-48">
        <Link href={href(locale, "news")} className="rule-link text-ash">{t.news.title}</Link>
        <h1 className="mt-8 max-w-[18ch] text-[clamp(2.6rem,7vw,6.8rem)] leading-[0.95] tracking-[-0.035em]">{title}</h1>
        <p className="mt-8 flex flex-wrap gap-x-5 text-ash">
          {a.category && <span className="text-leaf">{pick(a.category, "name", locale)}</span>}
          <span>{t.news.published} <time dateTime={a.publishedAt.toISOString()}>{formatDate(a.publishedAt, locale)}</time></span>
        </p>
        {(a.image || !video) && (
          <figure className="my-14">
            <Picture media={a.image} alt={(a.image && ((locale === "en" && a.image.altEn) || a.image.altFr)) || title} note={t.common.placeholder} sizes="100vw" priority className="aspect-[16/9]" />
          </figure>
        )}
        <div className="mx-auto mt-14 max-w-3xl">
          <p className="mb-10 text-[1.45rem] leading-snug text-white">{pick(a, "summary", locale)}</p>
          <Markdown className="max-w-none">{pick(a, "body", locale)}</Markdown>
          {video && <div className="mt-14"><VideoPlayer video={video} title={title} play={t.common.play} note={t.gallery.videoNote} /></div>}
          <div className="mt-16 border-t border-line pt-5"><Share url={url} title={title} labels={{ share: t.common.share, copy: t.common.copyLink, copied: t.common.copied }} /></div>
        </div>
      </article>
      {related.length > 0 && (
        <section className="shell border-t border-line py-20"><h2 className="title-section mb-12">{t.news.related}</h2><div className="grid gap-12 xl:grid-cols-2">{related.map((r) => <ArticleRow key={r.id} article={r} locale={locale} />)}</div></section>
      )}
    </>
  );
}
