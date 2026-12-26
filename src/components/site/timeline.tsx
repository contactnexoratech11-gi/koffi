"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { Dictionary } from "@/i18n/fr";

export type TimelineView = { id: string; year: number; kind: "MILESTONE" | "COLLABORATION" | "AWARD"; title: string; text: string; src: string | null };

export function Timeline({ entries, t }: { entries: TimelineView[]; t: Dictionary["biography"] }) {
  const [kind, setKind] = useState<TimelineView["kind"] | "ALL">("ALL");
  const [index, setIndex] = useState(0);
  const shown = entries.filter((e) => kind === "ALL" || e.kind === kind);
  const current = shown[Math.min(index, shown.length - 1)];
  const filters = [["ALL", t.timelineAll], ["MILESTONE", t.milestone], ["COLLABORATION", t.collaboration], ["AWARD", t.award]] as const;

  return (
    <div>
      <div role="group" aria-label={t.timeline} className="mb-10 flex flex-wrap gap-x-7">
        {filters.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={kind === key} onClick={() => { setKind(key); setIndex(0); }} className="min-h-11 border-b border-transparent text-ash hover:text-white aria-pressed:border-leaf aria-pressed:text-white">{label}</button>
        ))}
      </div>
      {!current ? <p className="text-ash">{t.none}</p> : (
        <div className="grid gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
          <ol className="border-y border-line lg:max-h-[30rem] lg:overflow-y-auto lg:pr-1">
            {shown.map((e) => (
              <li key={e.id}>
                <button type="button" aria-pressed={e.id === current.id} onClick={() => setIndex(shown.indexOf(e))} className="group grid w-full grid-cols-[4.5rem_1fr] items-baseline gap-4 border-b border-line py-4 text-left text-ash transition-colors hover:text-white aria-pressed:text-white">
                  <span className="font-display text-2xl group-aria-pressed:text-leaf">{e.year}</span><span>{e.title}{e.id === current.id && e.text && <span className="mt-2 block text-ash lg:hidden">{e.text}</span>}</span>
                </button>
              </li>
            ))}
          </ol>
          <div aria-live="polite" className="relative hidden min-h-[24rem] overflow-hidden [perspective:1200px] lg:block">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={current.id} initial={{ opacity: 0, rotateY: 14, x: 30 }} animate={{ opacity: 1, rotateY: 0, x: 0 }} exit={{ opacity: 0, rotateY: -10, x: -20 }} transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}>
                <p aria-hidden className="font-display text-[clamp(7rem,21vw,19rem)] leading-[0.8] tracking-[-0.07em] text-leaf">{current.year}</p>
                <h3 className="title-block mt-8">{current.title}</h3>
                <p className="lead mt-4 max-w-xl">{current.text}</p>
                {current.src && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={current.src} alt="" loading="lazy" className="mt-8 max-h-80" />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
