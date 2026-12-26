import Form from "next/form";
import Link from "next/link";
import { ArticleRow, Empty, PageHead } from "@/components/site/parts";
import { pick, resolveLocale } from "@/i18n";
import { href } from "@/i18n/routes";
import { pageMeta } from "@/lib/seo";
import { getArticleCategories, searchArticles } from "@/server/content";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "news", title: t.news.title });
}

export default async function News({ params, searchParams }: Props) {
  const { locale, t } = await resolveLocale(params);
  const query = await searchParams;
  const one = (key: string) => String([query[key]].flat()[0] ?? "").slice(0, 100).trim();
  const q = one("q");
  const category = one("c");
  const page = Math.min(500, Math.max(1, Math.trunc(Number(one("p"))) || 1));
  const [{ items, pages }, categories] = await Promise.all([searchArticles({ q, category, page }), getArticleCategories()]);
  const base = href(locale, "news");
  const link = (next: { c?: string; p?: number }) => {
    const s = new URLSearchParams();
    if (q) s.set("q", q);
    const c = next.c ?? category;
    if (c) s.set("c", c);
    if (next.p && next.p > 1) s.set("p", String(next.p));
    return s.size ? `${base}?${s}` : base;
  };
  const filtered = Boolean(q || category);
  const [first, ...rest] = items;
  return (
    <>
      <PageHead title={t.news.title} />
      <section className="shell pb-32">
        {(categories.length > 0 || filtered) && (
          <div className="mb-16 grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
            <Form action={base} className="flex max-w-xl items-end gap-6">
              {category && <input type="hidden" name="c" value={category} />}
              <label className="grow"><span className="text-ash">{t.news.searchLabel}</span><input type="search" name="q" defaultValue={q} className="field text-xl" /></label>
              <button className="min-h-11 text-mint">{t.common.search}</button>
            </Form>
            <nav aria-label={t.news.categories} className="flex flex-wrap gap-x-6">
              {[{ id: "", slug: "", nameFr: t.common.all, nameEn: t.common.all }, ...categories].map((c) => (
                <Link key={c.id} href={link({ c: c.slug })} aria-current={category === c.slug ? "true" : undefined} className="inline-flex min-h-11 items-center border-b border-transparent text-ash hover:text-white aria-[current]:border-leaf aria-[current]:text-white">{pick(c, "name", locale)}</Link>
              ))}
            </nav>
          </div>
        )}
        {!first ? (
          <Empty title={filtered ? t.common.noResult : t.news.empty} text={filtered ? undefined : t.news.emptyText}>
            {filtered ? <Link href={base} className="rule-link">{t.common.reset}</Link> : <a href="#newsletter" className="rule-link">{t.nav.newsletter}</a>}
          </Empty>
        ) : (
          <>
            <ArticleRow article={first} locale={locale} large />
            <div className="mt-20 grid gap-x-16 gap-y-14 xl:grid-cols-2">{rest.map((a) => <ArticleRow key={a.id} article={a} locale={locale} />)}</div>
          </>
        )}
        {pages > 1 && (
          <nav aria-label={t.common.page} className="mt-20 flex items-center justify-between border-t border-line pt-6">
            {page > 1 ? <Link href={link({ p: page - 1 })} className="rule-link">{t.common.previous}</Link> : <span />}
            <span className="text-ash">{t.common.page} {page} / {pages}</span>
            {page < pages ? <Link href={link({ p: page + 1 })} className="rule-link">{t.common.next}</Link> : <span />}
          </nav>
        )}
      </section>
    </>
  );
}
