"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Tilt } from "@/components/motion/tilt";
import type { Dictionary } from "@/i18n/fr";
import type { Video } from "@/lib/format";

export type GalleryView = { id: string; title: string; src: string | null; ratio: number; category: string; video: Video | null };
type Props = { items: GalleryView[]; categories: { slug: string; name: string }[]; t: Pick<Dictionary, "common" | "gallery">; filters?: boolean };

export function GalleryGrid({ items, categories, t, filters = true }: Props) {
  const [category, setCategory] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = category ? items.filter((i) => i.category === category) : items;
  const current = open === null ? null : shown[open];
  const move = (by: number) => setOpen((i) => (i === null ? null : (i + by + shown.length) % shown.length));

  useEffect(() => {
    const el = dialog.current!;
    if (current && !el.open) el.showModal();
    if (!current && el.open) el.close();
  }, [current]);

  return (
    <>
      {filters && categories.length > 1 && (
        <div role="group" aria-label={t.common.filter} className="mb-12 flex flex-wrap gap-x-7 gap-y-1">
          {[{ slug: "", name: t.common.all }, ...categories].map((c) => (
            <button key={c.slug} type="button" aria-pressed={category === c.slug} onClick={() => setCategory(c.slug)} className="min-h-11 border-b border-transparent text-ash hover:text-white aria-pressed:border-leaf aria-pressed:text-white">
              {c.name}
            </button>
          ))}
        </div>
      )}
      <div className="gap-5 sm:columns-2 xl:columns-3">
        {shown.map((item, i) => (
          <Tilt key={item.id} max={6} className="mb-5 break-inside-avoid">
            <button type="button" onClick={() => setOpen(i)} className="group relative block w-full overflow-hidden bg-coal text-left" style={{ aspectRatio: Math.min(Math.max(item.ratio, 0.66), 1.9) }}>
              {item.src && <Image src={item.src} alt={item.title} fill unoptimized={item.src.startsWith("https:")} sizes="(min-width:1280px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-1000 ease-stage group-hover:scale-105" />}
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-ink/90 p-5 pt-16">
                <span className="font-display text-xl leading-tight">{item.title}</span>
                {item.video && <span className="shrink-0 bg-leaf px-3 py-1 text-base text-ink">{t.common.play}</span>}
              </span>
            </button>
          </Tilt>
        ))}
      </div>

      <dialog
        ref={dialog}
        aria-label={t.gallery.viewer}
        onClose={() => setOpen(null)}
        onKeyDown={(e) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink text-white"
      >
        {current && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-6 px-5 py-3 md:px-8">
              <p className="tabular-nums text-ash" aria-live="polite">{open! + 1} / {shown.length}</p>
              <button type="button" onClick={() => setOpen(null)} className="min-h-11 text-lg hover:text-mint">{t.common.close}</button>
            </div>
            <div className="relative min-h-0 grow">
              {current.video ? (
                <iframe key={current.id} src={current.video.embed} title={current.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" className="mx-auto aspect-video max-h-full w-full max-w-6xl" />
              ) : (
                current.src && <Image key={current.id} src={current.src} alt={current.title} fill sizes="100vw" className="object-contain" />
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-8 px-5 py-4 md:px-8">
              <p><span className="font-display text-2xl">{current.title}</span></p>
              {shown.length > 1 && (
                <div className="flex gap-8">
                  <button type="button" onClick={() => move(-1)} className="min-h-11 hover:text-mint">{t.common.previous}</button>
                  <button type="button" onClick={() => move(1)} className="min-h-11 hover:text-mint">{t.common.next}</button>
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
