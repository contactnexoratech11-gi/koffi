import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { login } from "@/admin/auth-actions";
import { ActionForm, Input } from "@/components/admin/form";
import { currentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Espace administrateur" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/admin");
  return (
    <>
      <h1 className="mb-6">Espace administrateur</h1>
      <ActionForm action={login} submit="Se connecter">
        <Input name="email" type="email" label="E-mail" autoComplete="username" required />
        <Input name="password" type="password" label="Mot de passe" autoComplete="current-password" required />
      </ActionForm>
    </>
  );
}
