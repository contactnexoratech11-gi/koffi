"use client";

import { useState } from "react";
import type { Video } from "@/lib/format";

/** Le lecteur tiers n'est chargé qu'au clic : aucun cookie avant cela. */
export function VideoPlayer({ video, title, play, note }: { video: Video; title: string; play: string; note: string }) {
  const [on, setOn] = useState(false);
  return (
    <figure>
      <div className="relative aspect-video bg-coal">
        {on ? (
          <iframe src={video.embed} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" className="absolute inset-0 size-full" />
        ) : (
          <button type="button" onClick={() => setOn(true)} className="absolute inset-0 grid size-full place-items-center border border-line text-2xl hover:text-mint"><span className="font-display">{play}</span></button>
        )}
      </div>
      {!on && <figcaption className="mt-3 text-base text-ash">{note}</figcaption>}
    </figure>
  );
}
