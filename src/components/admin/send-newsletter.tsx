"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { SendProgress } from "@/admin/desk-actions";

export function SendNewsletter({ send, recipients, resume }: { send: () => Promise<SendProgress>; recipients: number; resume: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const run = async () => {
    dialog.current?.close();
    setBusy(true);
    let sent = 0;
    let failed = 0;
    try {
      for (;;) {
        const r = await send();
        if (r.error) { setStatus(r.error); break; }
        sent += r.sent;
        failed += r.failed;
        setStatus(`${sent} envoyés${failed ? `, ${failed} en échec` : ""}${r.remaining ? `, ${r.remaining} restants` : ". Envoi terminé."}`);
        if (!r.remaining) break;
      }
    } catch {
      setStatus("L’envoi s’est interrompu. Relancez-le : personne ne recevra deux fois le message.");
    }
    setBusy(false);
    router.refresh();
  };
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" className="btn btn-main" disabled={busy || !recipients} onClick={() => dialog.current?.showModal()}>{resume ? "Reprendre l’envoi" : "Envoyer aux abonnés"}</button>
      <p role="status">{status || <span className="text-ash">{recipients} destinataires confirmés</span>}</p>
      <dialog ref={dialog} className="panel m-auto max-w-md text-[#f5f3ee] backdrop:bg-ink/80">
        <p className="text-lg">Envoyer la dernière version enregistrée à {recipients} abonnés ?</p>
        <div className="mt-6 flex justify-end gap-3"><button type="button" className="btn" onClick={() => dialog.current?.close()}>Annuler</button><button type="button" className="btn btn-main" onClick={run}>Envoyer</button></div>
      </dialog>
    </div>
  );
}
