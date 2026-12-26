/** npm run admin:create -- email@domaine.com "Nom complet" : crée un super administrateur ou réinitialise son accès. */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const [email, name] = process.argv.slice(2);
if (!email?.includes("@") || !name) {
  console.error('Usage : npm run admin:create -- email@domaine.com "Nom complet"');
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 1 }) });
const password = randomBytes(12).toString("base64url");
const access = { passwordHash: await hashPassword(password), role: "SUPER_ADMIN" as const, active: true, mustChangePassword: true };
const key = email.trim().toLowerCase();
const user = await db.user.upsert({ where: { email: key }, create: { email: key, name, ...access }, update: access });
await db.session.deleteMany({ where: { userId: user.id } });
await db.$disconnect();
console.log(`Compte : ${key}\nMot de passe temporaire : ${password}\nIl devra être changé à la première connexion.`);
