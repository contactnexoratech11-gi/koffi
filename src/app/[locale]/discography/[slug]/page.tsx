import Link from "next/link";
import { notFound } from "next/navigation";
import { Tilt } from "@/components/motion/tilt";
import { ButtonLink } from "@/components/site/button";
import { Markdown } from "@/components/site/parts";
import { Sleeve } from "@/components/site/sleeve";
import { pick, resolveLocale } from "@/i18n";
import { href } from "@/i18n/routes";
import { env } from "@/lib/env";
import { jsonLd } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { getRelease, getReleases } from "@/server/content";

type Props = { params: Promise<{ locale: string; slug: string }> };
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const r = await getRelease((await params).slug);
  if (!r) return {};
  return pageMeta({ locale, route: "discography", slug: r.slug, title: `${r.title} (${r.year})`, description: pick(r, "description", locale).slice(0, 160) || `${r.title}, ${t.discography.types[r.type]}, ${r.year}.`, image: r.cover });
}

export default async function ReleasePage({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const { slug } = await params;
  const r = await getRelease(slug);
  if (!r) notFound();
  const d = t.discography;
  const near = (await getReleases()).filter((x) => x.id !== r.id).sort((a, b) => Math.abs(a.year - r.year) - Math.abs(b.year - r.year)).slice(0, 4);
  const description = pick(r, "description", locale);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "MusicAlbum", name: r.title, datePublished: String(r.year), byArtist: { "@type": "MusicGroup", name: "Koffi Olomidé" },
        url: env.siteUrl + href(locale, "discography", r.slug), ...(r.tracks.length && { numTracks: r.tracks.length, track: r.tracks.map((x) => ({ "@type": "MusicRecording", name: x.title })) }),
      })} />
      <article className="shell grid gap-14 pb-28 pt-36 lg:grid-cols-[1fr_1.15fr] lg:gap-24 lg:pt-44">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Tilt max={14}><Sleeve title={r.title} year={r.year} slug={r.slug} cover={r.cover} note={t.common.placeholder} sizes="(min-width:1024px) 45vw, 100vw" disc={false} priority /></Tilt>
        </div>
        <div>
          <p className="text-lg text-leaf">{d.types[r.type]}, {r.year}</p>
          <h1 className="mt-3 text-[clamp(2.8rem,7vw,6.6rem)] leading-[0.92] tracking-[-0.04em] [overflow-wrap:anywhere]">{r.title}</h1>
          {(r.credit || r.label) && (
            <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-3 text-lg">
              {r.credit && <div><dt className="text-base text-ash">{d.with}</dt><dd>{r.credit}</dd></div>}
              {r.label && <div><dt className="text-base text-ash">{d.label}</dt><dd>{r.label}</dd></div>}
            </dl>
          )}
          <div className="mt-10">
            {r.links.length ? (
              <><p className="mb-4 text-ash">{d.listenOn}</p><div className="flex flex-wrap gap-4">{r.links.map((l, i) => <ButtonLink key={l.url} href={l.url} external variant={i ? "line" : "leaf"}>{l.label}</ButtonLink>)}</div></>
            ) : <p className="text-ash">{d.noLinks}</p>}
          </div>
          {description && <Markdown className="mt-12">{description}</Markdown>}
          <h2 className="title-block mt-16">{d.tracks}</h2>
          {r.tracks.length ? (
            <ol className="mt-6 border-t border-line">
              {r.tracks.map((x, i) => (
                <li key={i} className="grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 border-b border-line py-4 text-lg"><span className="tabular-nums text-ash">{i + 1}</span><span>{x.title}</span><span className="tabular-nums text-ash">{x.duration}</span></li>
              ))}
            </ol>
          ) : <p className="mt-4 text-ash">{d.noTracks}</p>}
        </div>
      </article>
      <section className="shell border-t border-line py-20">
        <h2 className="title-block mb-10">{d.others}</h2>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4 lg:gap-x-12">
          {near.map((x) => (
            <li key={x.id}><Link href={href(locale, "discography", x.slug)} className="block"><Tilt><Sleeve title={x.title} year={x.year} slug={x.slug} cover={x.cover} note={t.common.placeholder} /></Tilt><span className="mt-4 block font-display text-xl">{x.title}</span></Link></li>
          ))}
        </ul>
      </section>
    </>
  );
}
