import { Markdown, PageHead } from "@/components/site/parts";
import { pick, resolveLocale } from "@/i18n";
import { pageMeta } from "@/lib/seo";
import { getPhotoCredits, getSite } from "@/server/content";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "legal", title: t.nav.legal });
}

export default async function Page({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const text = pick(await getSite("legal"), "legal", locale);
  const credits = await getPhotoCredits();
  return (
    <>
      <PageHead title={t.nav.legal} />
      <section className="shell pb-32">{text ? <Markdown>{text}</Markdown> : <p className="lead max-w-xl">{t.legal.pending}</p>}
        {credits.length > 0 && <div className="mt-20 max-w-2xl border-t border-line pt-6 text-base text-ash"><h2 className="mb-2 text-lg">{t.legal.photos}</h2><ul>{credits.map((c) => <li key={c.credit}>{c.sourceUrl ? <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{c.credit}</a> : c.credit}</li>)}</ul></div>}
      </section>
    </>
  );
}
