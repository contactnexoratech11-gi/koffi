import { Markdown, PageHead } from "@/components/site/parts";
import { pick, resolveLocale } from "@/i18n";
import { pageMeta } from "@/lib/seo";
import { getSite } from "@/server/content";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "privacy", title: t.nav.privacy });
}

export default async function Page({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const text = pick(await getSite("legal"), "privacy", locale);
  return (
    <>
      <PageHead title={t.nav.privacy} />
      <section className="shell pb-32">{text ? <Markdown>{text}</Markdown> : <p className="lead max-w-xl">{t.legal.pending}</p>}</section>
    </>
  );
}
