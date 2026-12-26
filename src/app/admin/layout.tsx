import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fontClass } from "@/styles/fonts";
import "@/styles/admin.css";

export const metadata: Metadata = { title: { default: "Koffi Management", template: "%s | Koffi Management" }, robots: { index: false, follow: false } };
// Toujours calculé à la demande : le nonce de la politique de sécurité change à chaque requête.
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <html lang="fr" className={fontClass}><body>{children}</body></html>;
}
