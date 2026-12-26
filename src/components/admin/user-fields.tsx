"use client";

import { useState } from "react";
import type { Role } from "@/generated/prisma/enums";
import { EDITOR_MODULES, MODULES, ROLES } from "@/lib/auth/permissions";
import { FieldShell, Input } from "./form";

export function UserFields({ user }: { user?: { name: string; email: string; role: Role; modules: string[]; active: boolean } }) {
  const [role, setRole] = useState<Role>(user?.role ?? "EDITOR");
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2"><Input name="name" label="Nom" required defaultValue={user?.name} /><Input name="email" type="email" label="E-mail" required defaultValue={user?.email} /></div>
      <FieldShell name="role" label="Rôle" help={ROLES[role].help}>{(aria) => <select {...aria} value={role} onChange={(e) => setRole(e.target.value as Role)} className="input">{Object.entries(ROLES).map(([v, r]) => <option key={v} value={v}>{r.label}</option>)}</select>}</FieldShell>
      {role === "EDITOR" && (
        <fieldset><legend className="mb-2">Modules autorisés</legend><div className="flex flex-wrap gap-x-6">{EDITOR_MODULES.map((m) => <label key={m} className="flex min-h-10 items-center gap-2"><input type="checkbox" name="modules" value={m} defaultChecked={user?.modules.includes(m)} className="size-5 accent-leaf" />{MODULES[m]}</label>)}</div></fieldset>
      )}
      {user && <label className="flex min-h-10 items-center gap-3"><input type="checkbox" name="active" defaultChecked={user.active} className="size-5 accent-leaf" />Compte actif</label>}
    </>
  );
}
