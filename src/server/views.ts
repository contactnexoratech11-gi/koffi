import "server-only";
import type { GalleryView } from "@/components/site/gallery-grid";
import { pick } from "@/i18n";
import type { Locale } from "@/i18n/routes";
import { parseVideo } from "@/lib/format";
import { mediaUrl } from "@/lib/storage-url";
import type { GalleryEntry } from "./content";

export function galleryView(item: GalleryEntry, locale: Locale): GalleryView {
  const video = item.kind === "VIDEO" ? parseVideo(item.videoUrl) : null;
  return {
    id: item.id, title: pick(item, "title", locale), video, category: item.category?.slug ?? "",
    src: item.image ? mediaUrl(item.image.key) : (video?.thumbnail ?? null),
    ratio: item.image?.width && item.image.height ? item.image.width / item.image.height : 16 / 9,
  };
}
