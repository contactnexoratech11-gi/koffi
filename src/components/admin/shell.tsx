"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

export type NavGroup = { title: string; links: { href: string; label: string; badge?: number }[] };

export function Shell({ groups, user, logout, children }: { groups: NavGroup[]; user: { name: string; role: string }; logout: () => Promise<void>; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[17rem_1fr]">
      <aside className="border-line bg-panel lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r">
        <div className="flex items-center justify-between border-b border-line px-5 py-4 lg:border-0">
          <Link href="/admin" className="font-display text-2xl tracking-tight">Koffi <em className="text-mint">Management</em></Link>
          <button type="button" className="btn lg:hidden" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}>{open ? "Fermer" : "Menu"}</button>
        </div>
        <nav id="admin-nav" aria-label="Administration" className={`px-3 pb-6 ${open ? "" : "hidden lg:block"}`}>
          {groups.map((g) => (
            <div key={g.title} className="mt-5">
              {g.title && <p className="px-2 pb-1 text-ash">{g.title}</p>}
              <ul>
                {g.links.map((l) => {
                  const active = l.href === "/admin" ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`);
                  return (
                    <li key={l.href}>
                      <Link href={l.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className="flex min-h-10 items-center justify-between rounded px-2 hover:bg-raise aria-[current]:bg-raise aria-[current]:text-mint">
                        {l.label}{l.badge ? <span className="tag tag-new">{l.badge}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <div className="mt-8 border-t border-line px-2 pt-5">
            <p>{user.name}</p>
            <p className="text-ash">{user.role}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
              <a href="/fr" target="_blank" className="py-1.5 text-mint hover:underline">Voir le site</a>
              <Link href="/admin/password" className="py-1.5 text-mint hover:underline">Mot de passe</Link>
              <form action={logout}><button className="py-1.5 text-mint hover:underline">Se déconnecter</button></form>
            </div>
          </div>
        </nav>
      </aside>
      <main className="min-w-0 px-5 py-8 md:px-10 md:py-10">{children}</main>
    </div>
  );
}
