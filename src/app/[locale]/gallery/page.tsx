import { GalleryGrid } from "@/components/site/gallery-grid";
import { Empty, PageHead } from "@/components/site/parts";
import { pick, resolveLocale } from "@/i18n";
import { pageMeta } from "@/lib/seo";
import { galleryView } from "@/server/views";
import { getGallery, getGalleryCategories } from "@/server/content";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "gallery", title: t.gallery.title });
}

export default async function Gallery({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const [items, categories] = await Promise.all([getGallery(), getGalleryCategories()]);
  return (
    <>
      <PageHead title={t.gallery.title} />
      <section className="shell pb-32">
        {items.length ? (
          <>
            <GalleryGrid items={items.map((i) => galleryView(i, locale))} categories={categories.map((c) => ({ slug: c.slug, name: pick(c, "name", locale) }))} t={{ common: t.common, gallery: t.gallery }} />
            {items.some((i) => i.kind === "VIDEO") && <p className="mt-10 text-base text-ash">{t.gallery.videoNote}</p>}
          </>
        ) : <Empty title={t.gallery.empty} />}
      </section>
    </>
  );
}
