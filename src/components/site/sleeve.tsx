import Image from "next/image";
import { mediaUrl } from "@/lib/storage-url";

type Props = { title: string; year: number; slug: string; cover: { key: string; altFr: string } | null; note: string; sizes?: string; disc?: boolean; priority?: boolean };

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Six compositions typographiques, choisies par le titre : une pochette provisoire reste reconnaissable. */
const looks = [
  { box: "bg-leaf text-ink", title: "bottom-[5cqw] left-[6cqw] right-[4cqw]", art: "circle" },
  { box: "bg-coal text-mint", title: "top-[17cqw] left-[6cqw] right-[4cqw] italic", art: "bars" },
  { box: "bg-[#dcefe3] text-ink", title: "bottom-[5cqw] left-[6cqw] right-[4cqw]", art: "half" },
  { box: "bg-[#0c1a13] text-leaf", title: "bottom-[5cqw] left-[6cqw] right-[4cqw] italic", art: "rings" },
  { box: "bg-[#0f4a2d] text-mint", title: "top-[17cqw] left-[6cqw] right-[4cqw]", art: "corner" },
  { box: "bg-ink text-white border border-line", title: "bottom-[5cqw] left-[6cqw] right-[4cqw]", art: "slash" },
] as const;

function Art({ kind }: { kind: (typeof looks)[number]["art"] }) {
  const line = { fill: "none", stroke: "currentColor", strokeWidth: 0.35 };
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
      {kind === "circle" && <circle cx="66" cy="38" r="25" fill="currentColor" />}
      {kind === "half" && <path d="M8 56a42 42 0 0 1 84 0z" fill="#1f9a5b" />}
      {kind === "bars" && [0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x="6" y={62 + i * 4.6} width={88 - i * i * 1.7} height={0.5 + i * 0.3} fill="currentColor" />)}
      {kind === "rings" && [10, 15, 20, 25, 30, 35, 40, 45].map((r) => <circle key={r} cx="72" cy="30" r={r} {...line} />)}
      {kind === "corner" && <path d="M100 50v50H50z" fill="currentColor" />}
      {kind === "slash" && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${30 + i * 9} 62 L${58 + i * 9} 14`} {...line} stroke="#27b26a" />)}
    </svg>
  );
}

export function Sleeve({ title, year, slug, cover, note, sizes = "(min-width: 1024px) 25vw, 60vw", disc = true, priority }: Props) {
  const look = looks[hash(slug) % looks.length]!;
  const longest = Math.max(...title.split(/\s+/).map((w) => w.length));
  const size = Math.min(23, 150 / Math.max(longest, 5), 190 / Math.sqrt(title.length * 9));
  return (
    <div className="relative aspect-square">
      {disc && (
        <div aria-hidden className="sleeve-disc absolute inset-[3%] rounded-full border border-line bg-[repeating-radial-gradient(circle,#0a0c0b_0_2px,#15201a_3px_4px)]">
          <div className="absolute inset-[34%] rounded-full bg-leaf" />
          <div className="absolute left-[60%] top-[45%] h-[10%] w-px bg-ink" />
        </div>
      )}
      <div className={`@container relative size-full overflow-hidden shadow-[0_24px_60px_-20px_#000] ${cover ? "bg-coal" : look.box}`}>
        {cover ? (
          <Image src={mediaUrl(cover.key)} alt={cover.altFr || title} fill sizes={sizes} priority={priority} className="object-cover" />
        ) : (
          <>
            <Art kind={look.art} />
            <p className="absolute inset-x-[6cqw] top-[5cqw] flex justify-between gap-2 text-[max(4cqw,10px)] leading-tight">
              <span>{note}</span>
              <span>{year}</span>
            </p>
            <p aria-hidden className={`absolute font-display leading-[0.88] tracking-[-0.04em] ${look.title}`} style={{ fontSize: `${size}cqw` }}>{title}</p>
          </>
        )}
      </div>
    </div>
  );
}
