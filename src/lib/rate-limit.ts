import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

/** Empreinte de l'adresse IP : on limite sans conserver de donnée personnelle. */
export async function clientFingerprint() {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return createHmac("sha256", env.appSecret).update(ip).digest("hex").slice(0, 24);
}

/** Compteur atomique partagé entre instances. Renvoie false quand la limite est dépassée. */
export async function allow(key: string, limit: number, windowSeconds: number) {
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < now()
        THEN now() + make_interval(secs => ${windowSeconds}) ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  // Même horloge et même fuseau que l'écriture : ne jamais comparer à une date de Node ici.
  if (Math.random() < 0.01) await db.$executeRaw`DELETE FROM "RateLimit" WHERE "resetAt" < now()`;
  return (rows[0]?.count ?? 1) <= limit;
}

export const resetLimit = (key: string) => db.rateLimit.deleteMany({ where: { key } });
