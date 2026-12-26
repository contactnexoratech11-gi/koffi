import { PageHead } from "@/components/site/parts";
import { ReleaseLibrary } from "@/components/site/release-library";
import { Sleeve } from "@/components/site/sleeve";
import { resolveLocale } from "@/i18n";
import { href } from "@/i18n/routes";
import { pageMeta } from "@/lib/seo";
import { getReleases } from "@/server/content";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "discography", title: t.discography.title, description: t.home.discographyText });
}

export default async function Discography({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const releases = await getReleases();
  return (
    <>
      <PageHead title={t.discography.title} />
      <section className="shell pb-32">
        <ReleaseLibrary
          t={{ common: t.common, discography: t.discography }}
          releases={releases.map((r) => ({
            id: r.id, href: href(locale, "discography", r.slug), title: r.title, year: r.year, type: t.discography.types[r.type],
            group: r.type === "SINGLE" ? "singles" : r.type === "COMPILATION" ? "compilations" : "albums",
            search: [r.title, r.credit, ...r.tracks.map((x) => x.title)].join(" "),
            sleeve: <Sleeve title={r.title} year={r.year} slug={r.slug} cover={r.cover} note={t.common.placeholder} sizes="(min-width:1280px) 22vw, (min-width:768px) 30vw, 46vw" />,
          }))}
        />
      </section>
    </>
  );
}
