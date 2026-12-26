import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { audit } from "@/lib/audit";
import { can } from "@/lib/auth/permissions";
import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { storage, storageReady } from "@/lib/storage";

const MAX = 15 * 1024 * 1024;
const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Les Route Handlers n'ont pas la vérification d'origine des Server Actions : elle est faite ici.
  const origin = request.headers.get("origin");
  if (!origin || (new URL(origin).host !== request.headers.get("host") && origin !== env.siteUrl)) return fail("Origine refusée.", 403);
  const user = await currentUser();
  if (!user || user.mustChangePassword || !can(user, "media", "edit")) return fail("Accès refusé.", 403);
  if (!storageReady) return fail("Le stockage cloud n’est pas configuré (Vercel Blob ou S3).", 503);
  if (Number(request.headers.get("content-length") ?? 0) > MAX + 10_000) return fail("Fichier trop lourd : 15 Mo au maximum.", 413);

  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || !file.size) return fail("Aucun fichier reçu.");
  if (file.size > MAX) return fail("Fichier trop lourd : 15 Mo au maximum.", 413);
  const input = Buffer.from(await file.arrayBuffer());
  const id = randomBytes(12).toString("hex");
  const originalName = file.name.slice(0, 200);

  let data;
  if (input.subarray(0, 5).toString("latin1") === "%PDF-") {
    data = { key: `${id}.pdf`, kind: "DOCUMENT" as const, mime: "application/pdf", size: input.length };
    await storage.put(data.key, input, data.mime);
  } else {
    // Réencodage complet : retire les métadonnées (position GPS comprise) et tout contenu actif.
    let output;
    try {
      const image = sharp(input, { limitInputPixels: 60_000_000 });
      const { format } = await image.metadata();
      if (!["jpeg", "png", "webp", "heif"].includes(format ?? "")) return fail("Format refusé. Utilisez JPEG, PNG, WebP ou PDF.");
      output = await image.rotate().resize({ width: 2800, height: 2800, fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });
    } catch {
      return fail("Cette image est illisible.");
    }
    data = { key: `${id}.webp`, kind: "IMAGE" as const, mime: "image/webp", size: output.info.size, width: output.info.width, height: output.info.height };
    await storage.put(data.key, output.data, data.mime);
  }
  const media = await db.media.create({ data: { ...data, originalName } });
  await audit({ user, action: "create", entity: "media", entityId: media.id, summary: originalName });
  return Response.json({ id: media.id, key: media.key, kind: media.kind, name: media.originalName });
}
