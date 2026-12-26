"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/site/button";
import { confirmSubscription, leaveNewsletter } from "@/server/form-actions";

/** Un bouton, et non un simple lien : les antivirus de messagerie ouvrent les liens tout seuls. */
export function TokenForm({ step, token, labels }: { step: "confirm" | "leave"; token: string; labels: { submit: string; done: string; invalid: string } }) {
  const [state, action, pending] = useActionState(step === "confirm" ? confirmSubscription : leaveNewsletter, "idle");
  if (state === "done") return <p role="status" className="title-block font-display text-leaf">{labels.done}</p>;
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="token" value={token} />
      <button disabled={pending} className={buttonClass()}>{labels.submit}</button>
      {state === "invalid" && <p role="alert" className="text-[#ff9d8a]">{labels.invalid}</p>}
    </form>
  );
}
