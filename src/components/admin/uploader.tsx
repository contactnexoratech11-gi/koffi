"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { accept, upload } from "./media-picker";

export function Uploader() {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const send = async (files: File[]) => {
    const problems: string[] = [];
    for (const [i, file] of files.entries()) {
      setStatus(`Envoi ${i + 1} sur ${files.length}…`);
      await upload(file).catch((e: Error) => problems.push(`${file.name} : ${e.message}`));
    }
    setStatus(problems.length ? problems.join(" ") : `${files.length} ${files.length > 1 ? "fichiers ajoutés" : "fichier ajouté"}.`);
    router.refresh();
  };
  return (
    <div className="mb-8 flex flex-wrap items-center gap-4">
      <label className="btn btn-main focus-within:outline-2 focus-within:outline-mint">Envoyer des fichiers<input type="file" multiple accept={accept.document} className="sr-only" onChange={(e) => { void send([...(e.target.files ?? [])]); e.target.value = ""; }} /></label>
      <p role="status">{status || <span className="text-ash">JPEG, PNG, WebP ou PDF, 15 Mo au maximum.</span>}</p>
    </div>
  );
}
