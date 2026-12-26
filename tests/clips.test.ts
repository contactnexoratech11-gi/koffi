import { expect, test } from "vitest";
import { clipsFromFeeds } from "../src/lib/clips";

const entry = (id: string, title: string, date: string, path = "watch?v=") => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><link href="https://www.youtube.com/${path}${id}"/><published>${date}</published></entry>`;

test("les clips restent visibles quand un album audio vient de sortir", () => {
  const recent = entry("aaaaaaaaaaa", "Koffi Olomide - VENUS (Audio officiel)", "2026-12-24") + entry("bbbbbbbbbbb", "Koffi - Nouveau (Clip officiel)", "2026-12-25") + entry("ccccccccccc", "Koffi en bref", "2026-12-25", "shorts/");
  const popular = entry("bbbbbbbbbbb", "Koffi - Nouveau (Clip officiel)", "2026-12-25") + entry("ddddddddddd", "Cindy - Brousse (Clip officiel)", "2026-12-26") + entry("eeeeeeeeeee", "Koffi - Loi (Clip Officiel)", "2014-08-22");
  expect(clipsFromFeeds([recent, popular]).map((c) => c.id)).toEqual(["bbbbbbbbbbb", "eeeeeeeeeee", "ddddddddddd"]);
  expect(clipsFromFeeds(["", ""])).toEqual([]);
});
