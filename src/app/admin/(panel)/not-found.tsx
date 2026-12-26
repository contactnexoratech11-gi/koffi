import Link from "next/link";

export default function Page() {
  return <div><h1>Page introuvable</h1><p className="my-4 text-ash">Ce contenu n’existe pas ou plus.</p><Link href="/admin" className="btn">Tableau de bord</Link></div>;
}
