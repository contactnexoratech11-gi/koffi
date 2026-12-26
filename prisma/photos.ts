/**
 * Photographies sous licence libre (Wikimedia Commons, Romario COFFI, CC BY-SA 4.0).
 * npm run db:photos : les importe et les place à l'accueil, en biographie et en galerie.
 * Relançable : ne remplace jamais un visuel déjà choisi au back-office.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import type { Prisma } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";
import { storage } from "../src/lib/storage";

const P = "Koffi Olomdé à la célébration du Vodoun Days 2024";
const photos: { file: string; use: string; fr: string; en: string }[] = [
  { file: `${P} à Ouidah au Bénin01 38.png`, use: "hero", fr: "Koffi Olomidé au micro, en gros plan", en: "Close-up of Koffi Olomidé at the microphone" },
  { file: `${P} à Ouidah au Bénin01 37.png`, use: "portraitId", fr: "Koffi Olomidé chante sur scène", en: "Koffi Olomidé singing on stage" },
  { file: `${P} a Ouidah au Bénin.png`, use: "secondImageId", fr: "Koffi Olomidé, bras ouverts face au public", en: "Koffi Olomidé, arms open to the audience" },
  { file: `${P} à Ouidah au Bénin01 40.png`, use: "gallery", fr: "Au micro", en: "At the microphone" },
  { file: `${P} a Ouidah au Bénin35.png`, use: "gallery", fr: "Avec l’orchestre", en: "With the orchestra" },
  { file: `${P} à Ouidah au Bénin44.png`, use: "gallery", fr: "Face à la scène", en: "Centre stage" },
  { file: `${P} à Ouidah au Bénin0136.png`, use: "gallery", fr: "En pleine chanson", en: "Mid-song" },
  { file: `${P} à Ouidah au Bénin35.png`, use: "gallery", fr: "Le chant et la guitare", en: "Voice and guitar" },
  { file: `${P} a Ouidah au Bénin0.png`, use: "gallery", fr: "De profil", en: "In profile" },
  { file: `${P} à Ouidah au Bénin01 41.png`, use: "gallery", fr: "Dans la lumière", en: "In the light" },
  { file: `${P} à Ouidah au Bénin0142.png`, use: "gallery", fr: "Sur fond rouge", en: "Against red" },
];

const agent = { headers: { "User-Agent": "media-import/1.0" } };

async function importPhoto({ file, use, fr, en }: (typeof photos)[number]) {
  const existing = await db.media.findFirst({ where: { originalName: file } });
  if (existing) return existing;
  const query = new URLSearchParams({ action: "query", format: "json", titles: `File:${file}`, prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "1920" });
  const page = Object.values((await (await fetch(`https://commons.wikimedia.org/w/api.php?${query}`, agent)).json()).query.pages)[0] as { imageinfo?: [{ thumburl: string; descriptionurl: string; extmetadata: { LicenseShortName: { value: string } } }] };
  const info = page.imageinfo?.[0];
  if (!info) throw new Error(`Introuvable : ${file}`);
  const license = info.extmetadata.LicenseShortName.value;
  if (license !== "CC BY-SA 4.0") throw new Error(`Licence inattendue (${license}) : ${file}`);
  const response = await fetch(info.thumburl, agent);
  if (!response.ok) throw new Error(`Téléchargement refusé (${response.status}) : ${file}`);
  const out = await sharp(Buffer.from(await response.arrayBuffer())).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });
  const key = `${randomBytes(12).toString("hex")}.webp`;
  await storage.put(key, out.data, "image/webp");
  return db.media.create({
    data: {
      key, kind: "IMAGE", mime: "image/webp", size: out.info.size, width: out.info.width, height: out.info.height, originalName: file, altFr: `${fr}, Ouidah, 2024`, altEn: `${en}, Ouidah, 2024`,
      credit: `Romario COFFI, ${license}${use === "gallery" ? "" : ", couleurs et cadrage modifiés"}`, sourceUrl: info.descriptionurl,
    },
  });
}

async function setImage(key: "hero" | "biography", field: string, id: string) {
  const row = await db.siteContent.findUnique({ where: { key } });
  const value = (row?.value ?? {}) as Prisma.JsonObject;
  if (value[field]) return;
  const next = { ...value, [field]: id };
  await db.siteContent.upsert({ where: { key }, create: { key, value: next }, update: { value: next } });
}

const category = await db.galleryCategory.findUnique({ where: { slug: "concerts" } });
for (const [position, photo] of photos.entries()) {
  const media = await importPhoto(photo);
  if (photo.use === "hero") await setImage("hero", "imageId", media.id);
  else if (photo.use !== "gallery") await setImage("biography", photo.use, media.id);
  else if (!(await db.galleryItem.count({ where: { imageId: media.id } }))) {
    await db.galleryItem.create({ data: { titleFr: photo.fr, titleEn: photo.en, imageId: media.id, categoryId: category?.id, position, status: "PUBLISHED" } });
  }
  console.log(`${photo.use} : ${photo.fr}`);
}
await db.$disconnect();
