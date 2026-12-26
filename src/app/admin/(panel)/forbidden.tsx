import Link from "next/link";

export default function Page() {
  return <div><h1>Accès refusé</h1><p className="my-4 text-ash">Votre rôle ne donne pas accès à cette partie.</p><Link href="/admin" className="btn">Tableau de bord</Link></div>;
}
