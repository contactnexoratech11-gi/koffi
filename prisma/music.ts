/**
 * npm run db:music : pochettes, titres et liens d'écoute des catalogues officiels (Deezer, Apple Music),
 * et comptes officiels indiqués par la chaîne YouTube de l'artiste.
 * Relançable : ne remplace jamais une valeur déjà saisie au back-office.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import type { Prisma } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";
import { storage } from "../src/lib/storage";

/** slug : [album Deezer, album Apple Music]. Correspondances vérifiées une à une sur les pochettes. */
const albums: Record<string, [number | null, number]> = {
  "ngounda": [1169466, 439559900], "iko-mbele-iko-nyuma": [8123648, 898112228], "ngobila": [1180751, 1008348582], "diva": [39884831, 1226394304],
  "ai-ai-ai-la-bombe-eclate": [7235698, 779010056], "henriquet": [6885389, 692942994], "elle-et-moi": [6885393, 692941434], "tcha-tcho": [7009395, 721021220],
  "les-prisonniers-dorment": [9863382, 976087046], "haut-de-gamme-koweit-rive-gauche": [9863378, 1070541934], "pas-de-faux-pas": [9873652, 976053773],
  "noblesse-oblige": [9395160, 953270831], "magie": [7404109, 1887987690], "v12": [7408916, 815324605], "wake-up": [7478053, 827253661], "chante-1985-1986": [1290985, 489717382],
  "loi": [9400518, 953596634], "ultimatum": [380112, 327991793], "n-djoli-78-79": [null, 1121793241], "droit-de-veto": [11348752, 1045163962], "attentat": [9559962, 961045412],
  "force-de-frappe": [11343788, 1045084530], "effrakata": [7418501, 817141819], "affaire-d-etat": [8574560, 817142414], "monde-arabe": [678400221, 1782899014],
  "boma-nga-n-elengi": [667159871, 1778592626], "danger-de-mort": [678392391, 1782897274], "swi": [699237711, 1791110930], "bord-ezanga-kombo": [855722362, 1852745917],
  "la-chicotte-a-papa": [9021385, 934218307], "abracadabra": [9818998, 1255142986], "13ieme-apotre": [11409764, 1048731979], "bana-zebola": [10589623, 1003725343],
  "nyataquance": [43279681, 1249428336], "papa-ngwasuma": [106875372, 1475983769], "legende-ed-diamond": [373374277, 1653406480], "platinium-vol-2": [722143331, 1800006986],
  "goat-intemporel-vol-1": [744525031, 1809419147],
};

const accounts = {
  youtube: "https://www.youtube.com/channel/UCZrtjyeundHobunr-h8Wlbg", spotify: "https://open.spotify.com/artist/7e14Bh8oZXNRmZxjhhTARb",
  appleMusic: "https://music.apple.com/fr/artist/121003466", instagram: "https://www.instagram.com/koffiolomide_officiel/",
  facebook: "https://www.facebook.com/Koffiolomideofficial/", tiktok: "https://www.tiktok.com/@koffiolomide_official", x: "https://x.com/koffi0lomide",
};

const get = async (url: string) => {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    // Deezer signale son quota (50 requêtes par 5 s) dans le corps, avec un statut 200.
    const body = await response.json();
    if (response.ok && !body.error) return body;
    if (attempt === 3) throw new Error(`${url} : ${JSON.stringify(body).slice(0, 120)}`);
    await new Promise((r) => setTimeout(r, 2500));
  }
};
const time = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

async function details([deezer, apple]: [number | null, number]) {
  if (deezer) {
    const [album, list] = await Promise.all([get(`https://api.deezer.com/album/${deezer}`), get(`https://api.deezer.com/album/${deezer}/tracks?limit=100`)]);
    return { cover: album.cover_xl as string, source: album.link as string, tracks: list.data.map((x: { title: string; duration: number }) => ({ title: x.title, duration: time(x.duration) })) };
  }
  const { results } = await get(`https://itunes.apple.com/lookup?id=${apple}&entity=song&country=FR&limit=100`);
  return {
    cover: results[0].artworkUrl100.replace("100x100", "1000x1000") as string, source: `https://music.apple.com/fr/album/${apple}`,
    tracks: results.slice(1).map((x: { trackName: string; trackTimeMillis: number }) => ({ title: x.trackName, duration: time(x.trackTimeMillis / 1000) })),
  };
}

const failed: string[] = [];
async function one([slug, ids]: [string, [number | null, number]]) {
  const release = await db.release.findUnique({ where: { slug } });
  if (!release) return;
  const empty = (value: Prisma.JsonValue) => !Array.isArray(value) || value.length === 0;
  if (release.coverId && !empty(release.tracks) && !empty(release.links)) return;
  const found = await details(ids);
  const data: Prisma.ReleaseUncheckedUpdateInput = {};
  if (!release.coverId) {
    const response = await fetch(found.cover, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`pochette ${response.status}`);
    const out = await sharp(Buffer.from(await response.arrayBuffer())).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });
    const key = `${randomBytes(12).toString("hex")}.webp`;
    await storage.put(key, out.data, "image/webp");
    data.coverId = (await db.media.create({ data: {
      key, kind: "IMAGE", mime: "image/webp", size: out.info.size, width: out.info.width, height: out.info.height, originalName: `pochette-${slug}.webp`,
      altFr: `Pochette de « ${release.title} »`, altEn: `Cover of “${release.title}”`, sourceUrl: found.source,
    } })).id;
  }
  if (empty(release.tracks) && found.tracks.length) data.tracks = found.tracks;
  if (empty(release.links)) data.links = [{ label: "Apple Music", url: `https://music.apple.com/fr/album/${ids[1]}` }, ...(ids[0] ? [{ label: "Deezer", url: `https://www.deezer.com/album/${ids[0]}` }] : [])];
  await db.release.update({ where: { slug }, data });
  console.log(`${release.title} : ${found.tracks.length} titres`);
}

const queue = Object.entries(albums);
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) { const job = next; await one(job).catch((e) => failed.push(`${job[0]} : ${e.message}`)); }
}));

const row = await db.siteContent.findUnique({ where: { key: "contact" } });
const saved = (row?.value ?? {}) as Prisma.JsonObject;
const value = { ...saved, ...Object.fromEntries(Object.entries(accounts).filter(([key]) => !saved[key])) };
await db.siteContent.upsert({ where: { key: "contact" }, create: { key: "contact", value }, update: { value } });

const missing = await db.release.findMany({ where: { coverId: null }, select: { title: true } });
console.log(`Sans pochette : ${missing.map((r) => r.title).join(", ") || "aucune"}`);
if (failed.length) { console.error("Échecs :\n" + failed.join("\n")); process.exitCode = 1; }
await db.$disconnect();
