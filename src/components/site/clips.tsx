"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Tilt } from "@/components/motion/tilt";
import type { Clip } from "@/server/youtube";

const thumb = (id: string, size = "hqdefault") => `https://i.ytimg.com/vi/${id}/${size}.jpg`;

function Poster({ clip }: { clip: Clip }) {
  const [src, setSrc] = useState(thumb(clip.id, "maxresdefault"));
  // YouTube renvoie une vignette grise de 120 px quand la grande image n'existe pas.
  return <Image src={src} alt="" fill unoptimized className="object-cover transition-transform duration-1000 ease-stage group-hover:scale-105" onError={() => setSrc(thumb(clip.id))} onLoad={(e) => { if (e.currentTarget.naturalWidth <= 120) setSrc(thumb(clip.id)); }} />;
}

/** Un seul lecteur, chargé au clic : aucun cookie YouTube avant cela. */
export function Clips({ clips, play, note }: { clips: Clip[]; play: string; note: string }) {
  const [current, setCurrent] = useState(clips[0]!);
  const [on, setOn] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const start = (clip: Clip) => {
    setCurrent(clip);
    setOn(true);
    stage.current?.scrollIntoView({ block: "center" });
  };
  return (
    <div>
      <div ref={stage} className="relative aspect-video overflow-hidden bg-ink shadow-[0_40px_120px_-40px_#0f7a48]">
        {on ? (
          <iframe key={current.id} src={`https://www.youtube-nocookie.com/embed/${current.id}?autoplay=1&rel=0`} title={current.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" className="absolute inset-0 size-full" />
        ) : (
          <button type="button" onClick={() => setOn(true)} className="group absolute inset-0 size-full text-left">
            <Poster key={current.id} clip={current} />
            <span className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20" />
            <span className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5 md:p-10">
              <span className="hidden max-w-3xl font-display sm:block text-[clamp(1.25rem,3vw,2.6rem)] leading-tight">{current.title}</span>
              <span className="bg-leaf px-6 py-3 font-medium text-ink group-hover:bg-mint">{play}</span>
            </span>
          </button>
        )}
      </div>
      <p className="mt-4 font-display text-xl leading-tight sm:hidden">{current.title}</p>
      <p className="mt-3 text-base text-ash">{note}</p>
      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-8 sm:gap-y-10 lg:grid-cols-3">
        {clips.slice(1).map((clip) => (
          <li key={clip.id}>
            <button type="button" onClick={() => start(clip)} aria-label={`${play} : ${clip.title}`} aria-pressed={on && current.id === clip.id} className="group block w-full text-left">
              <Tilt max={8}><span className="relative block aspect-video overflow-hidden bg-coal"><Image src={thumb(clip.id)} alt="" fill unoptimized className="object-cover transition-transform duration-1000 ease-stage group-hover:scale-105" /></span></Tilt>
              <span className="mt-3 block text-base leading-snug sm:mt-4 sm:text-lg transition-colors group-hover:text-mint group-aria-pressed:text-leaf">{clip.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Lecteur Spotify, chargé au clic pour la même raison. */
export function SpotifyPlayer({ src, open, note }: { src: string; open: string; note: string }) {
  const [on, setOn] = useState(false);
  return (
    <div>
      <div className={`fade-band relative overflow-hidden ${on ? "h-[30rem]" : "h-72"}`}>
        {on ? <iframe src={src} title="Spotify" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" className="absolute inset-0 size-full" /> : (
          <button type="button" onClick={() => setOn(true)} className="group absolute inset-0 flex size-full flex-col justify-between p-8 text-left md:p-10">
            <span className="font-display text-[clamp(2rem,4vw,3.4rem)] leading-none">Spotify</span>
            <span className="self-start bg-leaf px-6 py-3 font-medium text-ink group-hover:bg-mint">{open}</span>
          </button>
        )}
      </div>
      {!on && <p className="mt-3 text-base text-ash">{note}</p>}
    </div>
  );
}
