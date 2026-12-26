"use client";

import Link from "next/link";
import { Children, useEffect, useRef, type ReactNode } from "react";

/** Bac à disques : les pochettes pivotent autour du centre pendant le défilement. */
export function Crate({ children, label, previous, next }: { children: ReactNode; label: string; previous: string; next: string }) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = list.current!;
    const items = [...el.children] as HTMLElement[];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const place = () => {
      frame = 0;
      const center = el.scrollLeft + el.clientWidth / 2;
      for (const item of items) {
        const d = Math.max(-1.6, Math.min(1.6, (item.offsetLeft + item.offsetWidth / 2 - center) / (item.offsetWidth * 1.35)));
        const past = Math.sign(d) * Math.min(Math.abs(d), 1);
        item.style.transform = `translateX(${d * -11}%) translateZ(${-Math.abs(d) * 150}px) rotateY(${past * -48}deg)`;
        item.style.setProperty("--near", String(Math.max(0, 1 - Math.abs(d) * 1.8)));
        item.style.zIndex = String(20 - Math.round(Math.abs(d) * 10));
      }
    };
    const request = () => { frame ||= requestAnimationFrame(place); };
    el.scrollLeft = Math.max(0, (items[Math.min(3, items.length - 1)]?.offsetLeft ?? 0) - el.clientWidth / 2 + (items[0]?.offsetWidth ?? 0) / 2);
    if (still) return;
    place();
    el.addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", request);
      removeEventListener("resize", request);
    };
  }, []);

  const step = (direction: number) => {
    const el = list.current!;
    el.scrollBy({ left: direction * ((el.children[0] as HTMLElement | undefined)?.offsetWidth ?? 300), behavior: "smooth" });
  };

  return (
    <div>
      <ul ref={list} tabIndex={0} aria-label={label} className="crate relative flex snap-x snap-mandatory overflow-x-auto px-[calc(50vw-min(32vw,11.5rem))] py-14">
        {Children.map(children, (child) => <li className="w-[min(64vw,23rem)] shrink-0 snap-center px-2">{child}</li>)}
      </ul>
      <div className="shell flex justify-center gap-10">
        <button type="button" onClick={() => step(-1)} className="min-h-11 text-ash hover:text-mint">{previous}</button>
        <button type="button" onClick={() => step(1)} className="min-h-11 text-ash hover:text-mint">{next}</button>
      </div>
    </div>
  );
}

export function CrateItem({ href, title, year, listen, children }: { href: string; title: string; year: number; listen: string; children: ReactNode }) {
  return (
    <Link href={href} className="block focus-visible:outline-offset-8">
      {children}
      <span className="block" style={{ opacity: "var(--near, 1)" }}>
      <span className="mt-6 flex items-baseline justify-between gap-4">
        <span className="font-display text-2xl leading-tight">{title}</span>
        <span className="text-ash">{year}</span>
      </span>
      <span className="mt-1 inline-block text-mint underline decoration-leaf underline-offset-4">{listen}</span>
      </span>
    </Link>
  );
}
