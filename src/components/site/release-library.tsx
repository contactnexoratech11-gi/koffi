"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Tilt } from "@/components/motion/tilt";
import type { Dictionary } from "@/i18n/fr";

export type ReleaseView = { id: string; href: string; title: string; year: number; group: "albums" | "singles" | "compilations"; type: string; search: string; sleeve: ReactNode };
const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").toLowerCase();

export function ReleaseLibrary({ releases, t }: { releases: ReleaseView[]; t: Pick<Dictionary, "common" | "discography"> }) {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [tab, setTab] = useState<"all" | ReleaseView["group"]>("all");
  const years = useMemo(() => [...new Set(releases.map((r) => r.year))], [releases]);
  const q = normalize(query.trim());
  const shown = releases.filter((r) => (tab === "all" || r.group === tab) && (!year || r.year === Number(year)) && (!q || normalize(r.search).includes(q)));
  const d = t.discography;

  return (
    <>
      <div className="mb-14 grid gap-8 md:grid-cols-[1fr_14rem_auto] md:items-end">
        <label className="block"><span className="text-ash">{d.searchLabel}</span><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} className="field text-xl" /></label>
        <label className="block"><span className="text-ash">{d.year}</span>
          <select value={year} onChange={(e) => setYear(e.target.value)} className="field text-xl"><option value="">{d.allYears}</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
        </label>
        <div role="group" aria-label={d.type} className="flex flex-wrap gap-x-6">
          {(["all", "albums", "singles", "compilations"] as const).map((key) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className="min-h-11 border-b border-transparent text-ash hover:text-white aria-pressed:border-leaf aria-pressed:text-white">{d.tabs[key]}</button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="mb-8 text-ash">{shown.length ? `${shown.length} ${d.count}` : t.common.noResult}</p>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-14 md:grid-cols-3 md:gap-x-10 xl:grid-cols-4 xl:gap-x-14">
        {shown.map((r) => (
          <li key={r.id}>
            <Link href={r.href} className="block focus-visible:outline-offset-8">
              <Tilt>{r.sleeve}</Tilt>
              <span className="mt-5 block text-balance font-display text-[1.35rem] leading-tight">{r.title}</span>
              <span className="mt-1 block text-base text-ash">{r.year}, {r.type.toLowerCase()}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
