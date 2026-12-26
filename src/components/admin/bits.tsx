import Link from "next/link";
import type { ReactNode } from "react";

export function Head({ title, children, back }: { title: string; children?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8">
      {back && <Link href={back.href} className="mb-2 inline-block py-1 text-mint hover:underline">{back.label}</Link>}
      <div className="flex flex-wrap items-center justify-between gap-4"><h1>{title}</h1><div className="flex flex-wrap gap-3">{children}</div></div>
    </div>
  );
}

export function Notice({ children, tone = "ok" }: { children: ReactNode; tone?: "ok" | "warn" }) {
  return <p role="status" className={`mb-6 border-l-2 bg-panel px-4 py-3 ${tone === "ok" ? "border-okay" : "border-leaf"}`}>{children}</p>;
}

export function StatusTag({ status, label }: { status: string; label: string }) {
  const tone = ["PUBLISHED", "CONFIRMED", "ACTIVE", "SENT"].includes(status) ? "tag-on" : status === "NEW" ? "tag-new" : ["CANCELLED", "REJECTED", "FAILED"].includes(status) ? "tag-off" : "";
  return <span className={`tag ${tone}`}>{label}</span>;
}

export function Pager({ page, pages, params }: { page: number; pages: number; params: URLSearchParams }) {
  if (pages < 2) return null;
  const link = (p: number) => { const s = new URLSearchParams(params); s.set("page", String(p)); return `?${s}`; };
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center gap-4">
      {page > 1 && <Link className="btn" href={link(page - 1)}>Précédent</Link>}
      <span className="text-ash">Page {page} sur {pages}</span>
      {page < pages && <Link className="btn" href={link(page + 1)}>Suivant</Link>}
    </nav>
  );
}

export const pageOf = (params: URLSearchParams) => Math.min(10_000, Math.max(1, Math.trunc(Number(params.get("page"))) || 1));
