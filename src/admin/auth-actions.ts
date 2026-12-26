"use server";

import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { createSession, currentUser, destroySession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { allow, clientFingerprint, resetLimit } from "@/lib/rate-limit";
import type { AdminState } from "./content-actions";

// Vérifiée quand le compte n'existe pas : le temps de réponse ne révèle pas les adresses connues.
const DECOY = hashPassword("compte-inexistant");

export async function login(_: AdminState, form: FormData): Promise<AdminState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (!email || !password) return { error: "Indiquez votre e-mail et votre mot de passe." };
  const ip = await clientFingerprint();
  const key = `login:${email}:${ip}`;
  const allowed = (await allow(`login-ip:${ip}`, 30, 900)) && (await allow(key, 5, 900));
  if (!allowed) return { error: "Trop de tentatives. Réessayez dans quinze minutes." };

  const user = await db.user.findUnique({ where: { email } });
  const valid = await verifyPassword(password, user?.passwordHash ?? (await DECOY));
  if (!user || !valid || !user.active) {
    await audit({ user: null, action: "login-failed", entity: "session", summary: email });
    return { error: "E-mail ou mot de passe incorrect." };
  }
  await resetLimit(key);
  await createSession(user.id);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit({ user, action: "login", entity: "session", summary: "Session ouverte" });
  redirect(user.mustChangePassword ? "/admin/password" : "/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

export async function changePassword(_: AdminState, form: FormData): Promise<AdminState> {
  const me = await currentUser();
  if (!me) redirect("/admin/login");
  if (!(await allow(`password:${me.id}`, 8, 900))) return { error: "Trop de tentatives. Réessayez dans quinze minutes." };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(current, user.passwordHash))) return { error: "Le mot de passe actuel est incorrect." };
  const problem = passwordProblem(next) ?? (next === current ? "Choisissez un mot de passe différent de l’actuel." : null);
  if (problem) return { error: problem };
  if (next !== form.get("confirm")) return { error: "Les deux saisies du nouveau mot de passe diffèrent." };
  await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next), mustChangePassword: false } });
  await db.session.deleteMany({ where: { userId: me.id } });
  await createSession(me.id);
  await audit({ user: me, action: "update", entity: "session", summary: "Mot de passe modifié" });
  redirect("/admin");
}
