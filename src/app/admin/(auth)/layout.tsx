import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="w-full max-w-sm">
        <p className="mb-10 font-display text-4xl tracking-tight">Koffi <em className="text-mint">Management</em></p>
        {children}
      </div>
    </main>
  );
}
