"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div role="alert"><h1>Une erreur est survenue</h1><p className="my-4 text-ash">L’opération n’a pas abouti. Réessayez ; si le problème persiste, prévenez l’équipe technique.</p><button type="button" className="btn" onClick={reset}>Réessayer</button></div>;
}
