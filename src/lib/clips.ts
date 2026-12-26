export type Clip = { id: string; title: string; date: string };

const decode = (s: string) => s.replace(/&(quot|amp|lt|gt|#39);/g, (_, k: string) => ({ quot: '"', amp: "&", lt: "<", gt: ">", "#39": "'" })[k]!).replace(/\s+/g, " ").trim();

/** Clips contenus dans des flux YouTube : ni Shorts, ni titres audio (tous illustrés par la même pochette), ni doublons. */
export function clipsFromFeeds(feeds: string[]): Clip[] {
  const clips = new Map<string, Clip>();
  for (const entry of feeds.flatMap((xml) => xml.split("<entry>").slice(1))) {
    const pick = (tag: string) => new RegExp(`<${tag}>([^<]*)`).exec(entry)?.[1] ?? "";
    const clip = { id: pick("yt:videoId"), title: decode(pick("title")), date: pick("published") };
    if (/^[\w-]{11}$/.test(clip.id) && !entry.includes("/shorts/") && !/\b(audio|lyrics?|paroles)\b/i.test(clip.title)) clips.set(clip.id, clip);
  }
  // Ses propres titres d'abord, puis ceux des artistes de sa chaîne ; du plus récent au plus ancien.
  const own = (c: Clip) => Number(/koffi/i.test(c.title));
  return [...clips.values()].sort((a, b) => own(b) - own(a) || b.date.localeCompare(a.date));
}
