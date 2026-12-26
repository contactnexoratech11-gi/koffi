import "server-only";
import { clipsFromFeeds, type Clip } from "@/lib/clips";

export type { Clip };

async function feed(query: string) {
  try {
    const response = await fetch(`https://www.youtube.com/feeds/videos.xml?${query}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    return response.ok ? await response.text() : "";
  } catch {
    return "";
  }
}

/**
 * Clips de la chaîne, par ses flux publics : aucune clé, actualisés toutes les heures.
 * Chaque flux est limité à 15 vidéos : les plus vues (UULP…) complètent les dernières,
 * qui peuvent n'être que des titres audio à la sortie d'un album.
 */
export async function latestClips(channelUrl: string): Promise<Clip[]> {
  const id = /\/channel\/UC([\w-]{22})/.exec(channelUrl)?.[1];
  if (!id) return [];
  return clipsFromFeeds(await Promise.all([feed(`channel_id=UC${id}`), feed(`playlist_id=UULP${id}`)]));
}

export const spotifyEmbed = (url: string) => {
  const id = /open\.spotify\.com\/(?:intl-\w+\/)?artist\/(\w{22})/.exec(url)?.[1];
  return id ? `https://open.spotify.com/embed/artist/${id}?utm_source=generator&theme=0` : null;
};
