import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import type { Locale } from "@/i18n/routes";
import { href } from "@/i18n/routes";
import { pick } from "@/i18n";
import { formatDate } from "@/lib/format";
import { mediaUrl } from "@/lib/storage-url";
import type { Article, EventItem } from "@/server/content";
import { getDictionary } from "@/server/texts";

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="shell pb-14 pt-40 md:pb-20 md:pt-52">
      <h1 className="title-page rise -ml-[0.04em] [overflow-wrap:anywhere]">{title}</h1>
      {children && <div className="lead mt-8 max-w-2xl">{children}</div>}
    </div>
  );
}

export function Markdown({ children, className = "" }: { children: string; className?: string }) {
  return <div className={`prose-ko ${className}`}><ReactMarkdown disallowedElements={["img", "h1"]} unwrapDisallowed>{children}</ReactMarkdown></div>;
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="border-y border-line py-14">
      <p className="title-block font-display">{title}</p>
      {text && <p className="mt-3 max-w-xl text-ash">{text}</p>}
      {children && <div className="mt-8">{children}</div>}
    </div>
  );
}

export function Picture({ media, alt, className = "", sizes, note, priority }: { media: { key: string; altFr: string; altEn: string; credit: string } | null; alt: string; className?: string; sizes: string; note: string; priority?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-coal ${className}`}>
      {media ? (
        <Image src={mediaUrl(media.key)} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div className="absolute inset-0 border border-line bg-[repeating-radial-gradient(circle_at_85%_110%,#0a0f0c_0_9px,#12241a_10px_11px)]">
          <span className="absolute bottom-3 left-4 bg-ink px-2 text-base text-ash">{note}</span>
        </div>
      )}
    </div>
  );
}

export async function ArticleRow({ article, locale, large = false }: { article: Article; locale: Locale; large?: boolean }) {
  const t = await getDictionary(locale);
  const title = pick(article, "title", locale);
  return (
    <article className={`group relative grid gap-6 ${large ? "" : "sm:grid-cols-[14rem_1fr] sm:gap-8"}`}>
      <Picture media={article.image} alt="" note={t.common.placeholder} sizes={large ? "(min-width:1024px) 55vw, 100vw" : "(min-width:640px) 14rem, 100vw"} className={large ? "aspect-[16/10]" : "aspect-[4/3]"} />
      <div className="self-center">
        <p className="flex flex-wrap gap-x-4 text-base text-ash">
          {article.category && <span className="text-leaf">{pick(article.category, "name", locale)}</span>}
          <time dateTime={article.publishedAt.toISOString()}>{formatDate(article.publishedAt, locale)}</time>
        </p>
        <h3 className={`mt-2 ${large ? "text-[clamp(2rem,3.6vw,3.4rem)]" : "text-[1.7rem]"}`}>
          <Link href={href(locale, "news", article.slug)} className="transition-colors after:absolute after:inset-0 group-hover:text-mint">{title}</Link>
        </h3>
        <p className="mt-3 max-w-xl text-ash">{pick(article, "summary", locale)}</p>
        <span aria-hidden className="mt-4 inline-block text-mint underline decoration-leaf underline-offset-4">{t.common.read}</span>
      </div>
    </article>
  );
}

export async function EventRow({ event, locale }: { event: EventItem; locale: Locale }) {
  const t = (await getDictionary(locale)).events;
  const cancelled = event.status === "CANCELLED";
  const part = (options: Intl.DateTimeFormatOptions) => formatDate(event.date, locale, options);
  return (
    <li className="group relative grid grid-cols-[5.5rem_1fr] items-center gap-x-6 gap-y-3 border-t border-line py-8 transition-colors last:border-b hover:border-leaf md:grid-cols-[9rem_1.4fr_1fr_9rem] md:gap-x-10">
      <time dateTime={event.date.toISOString().slice(0, 10)} className="self-start leading-none md:self-center">
        <span className="block font-display text-[3.6rem] tracking-[-0.05em] text-leaf md:text-[5.5rem]">{part({ day: "2-digit" })}</span>
        <span className="mt-2 block text-base text-ash">{part({ month: "short", year: "numeric" })}</span>
      </time>
      <div>
        <h3 className={`text-[clamp(1.6rem,2.6vw,2.4rem)] ${cancelled ? "line-through decoration-1" : ""}`}>
          <Link href={href(locale, "events", event.slug)} className="after:absolute after:inset-0 group-hover:text-mint">{pick(event, "title", locale)}</Link>
        </h3>
        {event.organizer && <p className="mt-1 text-base text-ash">{t.organizer} : {event.organizer}</p>}
      </div>
      <p className="col-start-2 md:col-start-auto">
        {event.city}, {event.country}
        {event.venue && <span className="block text-ash">{event.venue}</span>}
      </p>
      <span className="col-start-2 md:col-start-auto md:text-right">
        {cancelled ? <strong className="font-medium text-[#ff9d8a]">{t.cancelled}</strong> : <span aria-hidden className="rule-link">{event.ticketUrl ? t.tickets : t.details}</span>}
      </span>
    </li>
  );
}
