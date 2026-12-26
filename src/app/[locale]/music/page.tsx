import Link from "next/link";
import { Tilt } from "@/components/motion/tilt";
import { ButtonLink } from "@/components/site/button";
import { Clips, SpotifyPlayer } from "@/components/site/clips";
import { PageHead } from "@/components/site/parts";
import { Sleeve } from "@/components/site/sleeve";
import { resolveLocale } from "@/i18n";
import { href } from "@/i18n/routes";
import { pageMeta } from "@/lib/seo";
import { SOCIALS } from "@/lib/site-content";
import { getReleases, getSite } from "@/server/content";
import { latestClips, spotifyEmbed } from "@/server/youtube";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "music", title: t.nav.music, description: t.music.lead });
}

export default async function Music({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  const contact = await getSite("contact");
  const [clips, releases] = await Promise.all([latestClips(contact.youtube), getReleases()]);
  const spotify = spotifyEmbed(contact.spotify);
  const accounts = SOCIALS.filter(([key]) => contact[key]);
  return (
    <>
      <PageHead title={t.nav.music}>{t.music.lead}</PageHead>

      {(clips.length > 0 || contact.youtube) && (
        <section className="shell pb-[clamp(5rem,9vw,8.5rem)]">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <h2 className="title-section">{t.music.videos}</h2>
            {contact.youtube && <ButtonLink href={contact.youtube} external variant="line">{t.music.channel}</ButtonLink>}
          </div>
          {clips.length > 0 && <Clips clips={clips.slice(0, 13)} play={t.common.play} note={t.gallery.videoNote} />}
        </section>
      )}

      <section className="fade-section">
        <div className="shell section grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="title-section">{t.music.listen}</h2>
            <p className="lead mt-5 max-w-md">{t.home.discographyText}</p>
            <ul className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3">
              {releases.filter((r) => r.cover).slice(0, 6).map((r) => (
                <li key={r.id}><Link href={href(locale, "discography", r.slug)} className="block"><Tilt><Sleeve title={r.title} year={r.year} slug={r.slug} cover={r.cover} note={t.common.placeholder} sizes="(min-width:1024px) 15vw, 45vw" disc={false} /></Tilt><span className="mt-3 block leading-snug">{r.title}</span></Link></li>
              ))}
            </ul>
            <p className="mt-10"><Link href={href(locale, "discography")} className="rule-link text-lg">{t.music.allAlbums}</Link></p>
          </div>
          {spotify && <SpotifyPlayer src={spotify} open={t.music.spotify} note={t.music.spotifyNote} />}
        </div>
      </section>

      {accounts.length > 0 && (
        <section className="shell section">
          <h2 className="title-section mb-10">{t.music.accounts}</h2>
          <ul className="border-t border-line">
            {accounts.map(([key, label]) => (
              <li key={key} className="border-b border-line">
                <a href={contact[key]} target="_blank" rel="noopener noreferrer me" className="group flex items-center justify-between gap-6 py-5 transition-colors hover:text-mint">
                  <span className="font-display text-[clamp(1.5rem,3vw,2.6rem)] leading-tight">{label}</span>
                  <span className="text-ash group-hover:text-mint">{t.common.follow}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
