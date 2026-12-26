import Link from "next/link";
import { createUser } from "@/admin/desk-actions";
import { Head } from "@/components/admin/bits";
import { ActionForm } from "@/components/admin/form";
import { UserFields } from "@/components/admin/user-fields";
import { ROLES } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default async function Users() {
  await requirePermission("users");
  const users = await db.user.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <>
      <Head title="Utilisateurs" />
      <div className="mb-12 overflow-x-auto"><table className="table"><thead><tr><th>Nom</th><th>Rôle</th><th>Dernière connexion</th><th>État</th></tr></thead><tbody>
        {users.map((u) => <tr key={u.id}><td><Link href={`/admin/users/${u.id}`} className="font-medium hover:text-mint hover:underline">{u.name}</Link><span className="block text-ash">{u.email}</span></td><td>{ROLES[u.role].label}</td><td className="text-ash">{u.lastLoginAt ? formatDate(u.lastLoginAt) : "Jamais"}</td><td><span className={`tag ${u.active ? "tag-on" : "tag-off"}`}>{u.active ? "Actif" : "Désactivé"}</span></td></tr>)}
      </tbody></table></div>
      <section className="panel max-w-3xl"><h2 className="mb-5">Créer un compte</h2><ActionForm action={createUser} submit="Créer le compte"><UserFields /></ActionForm></section>
    </>
  );
}
