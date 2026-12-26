import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import { isStorageKey, storage } from "@/lib/storage";

export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isStorageKey(key)) return new Response(null, { status: 404 });
  const headers = new Headers({
    "Content-Type": key.endsWith(".pdf") ? "application/pdf" : "image/webp",
    // Une clé n'est jamais réutilisée : le contenu est immuable.
    "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "X-Content-Type-Options": "nosniff",
  });
  if (new URL(request.url).searchParams.has("download")) {
    const item = await db.pressItem.findFirst({ where: { file: { key }, downloadable: true, status: "PUBLISHED" }, include: { file: true } });
    if (!item) return new Response(null, { status: 404 });
    headers.set("Content-Disposition", `attachment; filename="${slugify(item.titleFr)}.${key.split(".")[1]}"`);
    headers.set("Cache-Control", "private, no-store");
  }
  const data = await storage.get(key);
  return data ? new Response(data, { headers }) : new Response(null, { status: 404 });
}
