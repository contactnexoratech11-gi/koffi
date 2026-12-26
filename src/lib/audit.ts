import "server-only";
import { db } from "@/lib/db";

type Entry = { user?: { id: string; name: string } | null; action: string; entity: string; entityId?: string; summary: string };

export async function audit({ user, action, entity, entityId, summary }: Entry) {
  await db.auditLog.create({
    data: { userId: user?.id, actor: user?.name ?? "Site public", action, entity, entityId, summary: summary.slice(0, 300) },
  });
}
