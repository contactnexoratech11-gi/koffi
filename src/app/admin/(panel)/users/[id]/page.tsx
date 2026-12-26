import { notFound } from "next/navigation";
import { resetUserPassword, updateUser } from "@/admin/desk-actions";
import { Head } from "@/components/admin/bits";
import { ActionForm } from "@/components/admin/form";
import { UserFields } from "@/components/admin/user-fields";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function EditUser({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("users", "edit");
  const user = await db.user.findUnique({ where: { id: (await params).id }, select: { id: true, name: true, email: true, role: true, modules: true, active: true } });
  if (!user) notFound();
  return (
    <>
      <Head title={user.name} back={{ href: "/admin/users", label: "Utilisateurs" }} />
      <div className="max-w-3xl space-y-8">
        <section className="panel"><ActionForm action={updateUser.bind(null, user.id)} submit="Enregistrer"><UserFields user={user} /></ActionForm></section>
        <section className="panel"><h2 className="mb-2">Mot de passe</h2><ActionForm action={resetUserPassword.bind(null, user.id)} submit="Réinitialiser le mot de passe"><p className="text-ash">Ferme les sessions en cours et génère un mot de passe temporaire.</p></ActionForm></section>
      </div>
    </>
  );
}
