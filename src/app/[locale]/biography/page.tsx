import { Picture, Markdown, PageHead } from "@/components/site/parts";
import { Tilt } from "@/components/motion/tilt";
import { Timeline } from "@/components/site/timeline";
import { pick, resolveLocale } from "@/i18n";
import { pageMeta } from "@/lib/seo";
import { mediaUrl } from "@/lib/storage-url";
import { getMedia, getSite, getTimeline } from "@/server/content";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "biography", title: t.biography.title });
}

export default async function Biography({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const [bio, timeline] = await Promise.all([getSite("biography"), getTimeline()]);
  const [portrait, second] = await Promise.all([getMedia(bio.portraitId), getMedia(bio.secondImageId)]);
  const body = pick(bio, "body", locale);
  // Le texte se partage en deux au milieu de ses chapitres pour alterner avec les images.
  const chapters = body.split(/\n(?=## )/);
  const cut = Math.ceil(chapters.length / 2);
  const alt = (m: typeof portrait) => (m && ((locale === "en" && m.altEn) || m.altFr)) || "Koffi Olomidé";
  return (
    <>
      <PageHead title={t.biography.title}>{t.biography.lead}</PageHead>
      <section className="shell grid gap-12 pb-24 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
        <div className="self-start lg:sticky lg:top-28"><Tilt max={5}><Picture media={portrait} alt={alt(portrait)} note={t.common.photoPending} sizes="(min-width:1024px) 45vw, 100vw" className="gilded aspect-[4/5]" priority /></Tilt></div>
        <Markdown className="self-end">{chapters.slice(0, cut).join("\n")}</Markdown>
      </section>
      {chapters.length > cut && (
        <section className="shell grid gap-12 pb-28 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
          <Markdown className="lg:order-none">{chapters.slice(cut).join("\n")}</Markdown>
          <div className="self-start lg:sticky lg:top-28"><Tilt max={5}><Picture media={second} alt={alt(second)} note={t.common.photoPending} sizes="(min-width:1024px) 45vw, 100vw" className="gilded aspect-[4/5]" /></Tilt></div>
        </section>
      )}
      {timeline.length > 0 && (
        <section className="bg-coal section">
          <div className="shell">
            <h2 className="title-section mb-10">{t.biography.timeline}</h2>
            <Timeline t={t.biography} entries={timeline.map((e) => ({ id: e.id, year: e.year, kind: e.kind, title: pick(e, "title", locale), text: pick(e, "text", locale), src: e.image && mediaUrl(e.image.key) }))} />
          </div>
        </section>
      )}
    </>
  );
}
