"use client";

import { useState } from "react";

export function Share({ url, title, labels }: { url: string; title: string; labels: { share: string; copy: string; copied: string } }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const targets = [
    ["WhatsApp", `https://wa.me/?text=${text}%20${u}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["X", `https://x.com/intent/post?url=${u}&text=${text}`],
  ];
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <div className="flex flex-wrap items-center gap-x-6">
      <span className="text-ash">{labels.share}</span>
      {targets.map(([name, link]) => <a key={name} href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-mint">{name}</a>)}
      <button type="button" onClick={copy} className="min-h-11 hover:text-mint"><span aria-live="polite">{copied ? labels.copied : labels.copy}</span></button>
    </div>
  );
}
