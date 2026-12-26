"use client";

import { useRef, useState } from "react";
import { mediaUrl } from "@/lib/storage-url";
import { FieldShell } from "./form";

export type MediaOption = { id: string; key: string; kind: "IMAGE" | "DOCUMENT"; name: string };

/** Réduit l'image dans le navigateur : envoi plus rapide, et sous la limite de 4,5 Mo de Vercel. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 1_500_000) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2800 / Math.max(bitmap.width, bitmap.height));
    const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.9 });
    return blob.size < file.size ? new File([blob], file.name, { type: blob.type }) : file;
  } catch {
    return file;
  }
}

export async function upload(file: File): Promise<MediaOption> {
  const body = new FormData();
  body.set("file", await shrink(file));
  const response = await fetch("/admin/upload", { method: "POST", body });
  const result = await response.json().catch(() => ({ error: response.status === 413 ? "Fichier trop lourd pour ce serveur." : "L’envoi a échoué." }));
  if (!response.ok) throw new Error(result.error);
  return result;
}

export const accept = { image: "image/jpeg,image/png,image/webp", document: "image/jpeg,image/png,image/webp,application/pdf" };

export function MediaPicker({ name, label, help, type, library, value }: { name: string; label: string; help?: string; type: "image" | "document"; library: MediaOption[]; value: string }) {
  const [items, setItems] = useState(library);
  const [selected, setSelected] = useState(value);
  const [status, setStatus] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const choices = items.filter((m) => type === "document" || m.kind === "IMAGE");
  const current = items.find((m) => m.id === selected);

  const choose = (id: string) => {
    setSelected(id);
    hidden.current?.dispatchEvent(new Event("change", { bubbles: true }));
    dialog.current?.close();
  };
  const send = async (file?: File) => {
    if (!file) return;
    setStatus("Envoi en cours…");
    try {
      const media = await upload(file);
      setItems((list) => [media, ...list]);
      choose(media.id);
      setStatus("Fichier ajouté. Enregistrez pour l’appliquer.");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "L’envoi a échoué.");
    }
  };

  return (
    <FieldShell name={name} label={label} help={help}>
      {(aria) => (
        <div className="flex flex-wrap items-center gap-4">
          <input ref={hidden} type="hidden" name={name} value={selected} />
          <Thumb media={current} />
          <div className="flex flex-wrap gap-2">
            <label className="btn focus-within:outline-2 focus-within:outline-mint">Envoyer un fichier<input {...aria} name={undefined} type="file" accept={accept[type]} className="sr-only" onChange={(e) => { void send(e.target.files?.[0]); e.target.value = ""; }} /></label>
            {choices.length > 0 && <button type="button" className="btn" onClick={() => dialog.current?.showModal()}>Choisir dans les fichiers</button>}
            {selected && <button type="button" className="btn btn-danger" onClick={() => choose("")}>Retirer</button>}
          </div>
          <p role="status" className="text-ash">{status}</p>
          <dialog ref={dialog} aria-label="Choisir un fichier" className="panel m-auto max-h-[85dvh] w-[min(60rem,94vw)] max-w-none overflow-y-auto text-[#f5f3ee] backdrop:bg-ink/80">
            <div className="mb-4 flex items-center justify-between"><h2>Choisir un fichier</h2><button type="button" className="btn" onClick={() => dialog.current?.close()}>Fermer</button></div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {choices.map((m) => <li key={m.id}><button type="button" onClick={() => choose(m.id)} aria-pressed={m.id === selected} className="w-full rounded border border-transparent p-1 text-left hover:border-leaf aria-pressed:border-leaf"><Thumb media={m} wide /><span className="block truncate">{m.name}</span></button></li>)}
            </ul>
          </dialog>
        </div>
      )}
    </FieldShell>
  );
}

export function Thumb({ media, wide }: { media?: MediaOption; wide?: boolean }) {
  const box = wide ? "aspect-square w-full" : "size-24";
  if (!media) return <span className={`${box} grid place-items-center rounded border border-dashed border-line text-ash`}>Aucun</span>;
  if (media.kind === "DOCUMENT") return <span className={`${box} grid place-items-center rounded bg-raise`}>PDF</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={mediaUrl(media.key)} alt={media.name} loading="lazy" className={`${box} rounded bg-raise object-cover`} />;
}
