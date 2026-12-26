import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { changePassword } from "@/admin/auth-actions";
import { ActionForm, Input } from "@/components/admin/form";
import { currentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Mot de passe" };

export default async function PasswordPage() {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return (
    <>
      <h1 className="mb-3">Changer de mot de passe</h1>
      <p className="mb-6 text-ash">{user.mustChangePassword ? "Votre mot de passe est temporaire. Choisissez le vôtre pour continuer." : "Vos autres sessions seront fermées."} 12 caractères au minimum.</p>
      <ActionForm action={changePassword} submit="Enregistrer">
        <Input name="current" type="password" label="Mot de passe actuel" autoComplete="current-password" required />
        <Input name="next" type="password" label="Nouveau mot de passe" autoComplete="new-password" required />
        <Input name="confirm" type="password" label="Confirmer le nouveau mot de passe" autoComplete="new-password" required />
      </ActionForm>
    </>
  );
}
